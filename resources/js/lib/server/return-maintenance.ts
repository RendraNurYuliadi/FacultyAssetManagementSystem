import 'server-only';
import { randomBytes } from 'node:crypto';
import { MongoServerError, ObjectId, type Db } from 'mongodb';
import type { ComplaintDocument } from '../../../../app/api/complaints/route';
import type { UserNotification } from './activity';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from './returns';
import {
    isManagementImageUrl,
    safeExternalImageUrls,
} from './image-url';

type EnsureReturnMaintenanceCasesOptions = {
    returnIds?: ObjectId[];
    actorId?: ObjectId;
    actorName?: string;
    notifyManagers?: boolean;
};

function maintenanceComplaintCode() {
    return `ADU-${new Date().getFullYear()}-${randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;
}

async function nextMaintenanceComplaintCode(
    db: Db,
    sourceReturnAssetKey: string,
) {
    const complaints =
        db.collection<ComplaintDocument>('complaints');
    let code = maintenanceComplaintCode();
    while (
        await complaints.findOne(
            { code },
            { projection: { _id: 1 } },
        )
    ) {
        code = maintenanceComplaintCode();
    }

    return {
        _id: new ObjectId(),
        code,
        sourceReturnAssetKey,
    };
}

export async function ensureReturnMaintenanceCases(
    db: Db,
    options: EnsureReturnMaintenanceCasesOptions = {},
) {
    await ensureReturnDataModel(db);
    const returnCollection =
        db.collection<ReturnDocument>('returns');
    const complaintCollection =
        db.collection<ComplaintDocument>('complaints');
    const returnRequests = await returnCollection
        .find(
            options.returnIds?.length
                ? { _id: { $in: options.returnIds } }
                : {
                      assets: {
                          $elemMatch: {
                              qrProcessedAt: {
                                  $exists: true,
                                  $nin: [null, ''],
                              },
                              inspectionCondition: {
                                  $in: ['Rusak Ringan', 'Rusak Berat'],
                              },
                          },
                      },
                  },
        )
        .toArray();

    await Promise.all([
        complaintCollection.createIndex(
            { code: 1 },
            { unique: true },
        ),
        complaintCollection.createIndex(
            { sourceReturnAssetKey: 1 },
            { unique: true, sparse: true },
        ),
    ]);
    const migrationTime = new Date();
    await complaintCollection.updateMany(
        {
            sourceReturnAssetKey: { $exists: true },
            status: 'Diproses',
            maintenanceSchedule: { $exists: false },
        },
        {
            $set: { status: 'Menunggu', updatedAt: migrationTime },
            $push: {
                history: {
                    status: 'Menunggu',
                    action: 'Menunggu persetujuan pemeliharaan',
                    note: 'Kasus hasil pemeriksaan QR menunggu persetujuan. Stok baru berkurang setelah maintenance disetujui.',
                    actorId: new ObjectId(),
                    actorName: 'Sistem FAMS',
                    createdAt: migrationTime,
                },
            },
        },
    );

    const [pendingComplaints, processingComplaints] = await Promise.all([
        complaintCollection
            .find(
                {
                    status: 'Menunggu',
                    maintenanceSchedule: { $exists: false },
                },
                {
                    projection: {
                        assetId: 1,
                        sourceReturnAssetKey: 1,
                    },
                },
            )
            .toArray(),
        complaintCollection
            .find(
                { status: 'Diproses' },
                { projection: { assetId: 1, sourceReturnAssetKey: 1 } },
            )
            .toArray(),
    ]);
    const approvedMaintenanceAssetIds = new Set(
        processingComplaints.map(
            (complaint) =>
                complaint.sourceReturnAssetKey?.split(':').pop() ??
                complaint.assetId,
        ),
    );
    const assets = db.collection<{
        _id: ObjectId;
        status: string;
    }>('assets');
    for (const complaint of pendingComplaints) {
        const assetId =
            complaint.sourceReturnAssetKey?.split(':').pop() ??
            complaint.assetId;
        if (
            !assetId ||
            !ObjectId.isValid(assetId) ||
            approvedMaintenanceAssetIds.has(assetId)
        ) {
            continue;
        }
        await assets.updateOne(
            {
                _id: new ObjectId(assetId),
                status: 'Diproses Maintenance',
            },
            {
                $set: {
                    status: 'Tersedia',
                    updatedAt: migrationTime,
                },
            },
        );
    }

    const createdComplaintIds: ObjectId[] = [];
    const createdCases: {
        returnRequest: ReturnDocument;
        assetId: string;
        assetName: string;
        condition: 'Rusak Ringan' | 'Rusak Berat';
    }[] = [];
    for (const returnRequest of returnRequests) {
        for (const returnAsset of returnRequest.assets ?? []) {
            const condition = returnAsset.inspectionCondition;
            if (
                !returnAsset.qrProcessedAt ||
                (condition !== 'Rusak Ringan' &&
                    condition !== 'Rusak Berat') ||
                !ObjectId.isValid(returnAsset.id)
            ) {
                continue;
            }

            const sourceReturnAssetKey =
                `${returnRequest._id.toString()}:${returnAsset.id}`;
            if (
                await complaintCollection.findOne(
                    { sourceReturnAssetKey },
                    { projection: { _id: 1 } },
                )
            ) {
                continue;
            }

            const now = new Date();
            const processedAt =
                returnAsset.qrProcessedAt instanceof Date
                    ? returnAsset.qrProcessedAt
                    : new Date(returnAsset.qrProcessedAt);
            const reportedAt = Number.isNaN(processedAt.getTime())
                ? now
                : processedAt;
            const actorId =
                options.actorId ??
                returnAsset.qrProcessedBy ??
                returnRequest.userId;
            const actorName = options.actorName ?? 'Sistem FAMS';
            const assetName =
                returnAsset.name || returnAsset.code || returnAsset.id;
            const inspectionNote =
                returnAsset.inspectionNotes?.trim() || '';
            const code = await nextMaintenanceComplaintCode(
                db,
                sourceReturnAssetKey,
            );
            const complaint: ComplaintDocument = {
                ...code,
                userId: returnRequest.userId,
                reporter: returnRequest.borrower,
                reporterId: returnRequest.identity,
                assetId: returnAsset.id,
                assetCode: returnAsset.code,
                assetName,
                category: returnAsset.type,
                location: returnAsset.location || '',
                conditionAtReport: condition,
                priority:
                    condition === 'Rusak Berat' ? 'Darurat' : 'Sedang',
                status: 'Menunggu',
                quantity: returnAsset.quantity,
                photos: (returnRequest.photos ?? [])
                    .filter((photo) => isManagementImageUrl(photo, 'returns'))
                    .slice(0, 10),
                imageUrls: safeExternalImageUrls(returnRequest.imageUrls),
                title: `Kerusakan saat pengembalian: ${assetName}`.slice(
                    0,
                    150,
                ),
                description: [
                    `Kondisi ${condition} dicatat saat pemeriksaan pengembalian ${returnRequest.code}.`,
                    inspectionNote,
                ]
                    .filter(Boolean)
                    .join(' ')
                    .slice(0, 2000),
                reportedAt,
                updatedAt: reportedAt,
                handler: actorName,
                followUp:
                    'Hasil pemeriksaan QR menunggu persetujuan. Stok unit terdampak baru berkurang setelah disetujui dan jadwal pemeliharaan ditetapkan.',
                history: [
                    {
                        status: 'Menunggu',
                        action: 'Menunggu persetujuan dari pemeriksaan QR',
                        note: [
                            `Pengembalian ${returnRequest.code} diproses oleh ${actorName}.`,
                            inspectionNote,
                        ]
                            .filter(Boolean)
                            .join(' '),
                        actorId,
                        actorName,
                        createdAt: reportedAt,
                    },
                ],
            };

            let result;
            try {
                result = await complaintCollection.updateOne(
                    { sourceReturnAssetKey },
                    { $setOnInsert: complaint },
                    { upsert: true },
                );
            } catch (error) {
                if (
                    error instanceof MongoServerError &&
                    error.code === 11000 &&
                    (await complaintCollection.findOne(
                        { sourceReturnAssetKey },
                        { projection: { _id: 1 } },
                    ))
                ) {
                    continue;
                }
                throw error;
            }
            if (!result.upsertedId) continue;

            createdComplaintIds.push(result.upsertedId);
            createdCases.push({
                returnRequest,
                assetId: returnAsset.id,
                assetName,
                condition,
            });
        }
    }

    if (options.notifyManagers && createdCases.length) {
        const managers = await db
            .collection<{ _id: ObjectId }>('users')
            .find(
                { role: { $in: ['admin', 'pengelola'] } },
                { projection: { _id: 1 } },
            )
            .toArray();
        const notifications =
            db.collection<UserNotification>('notifications');
        const createdAt = new Date();

        for (const createdCase of createdCases) {
            const eventPath =
                `/events/returns/${createdCase.returnRequest._id.toString()}` +
                `/maintenance/${createdCase.assetId}`;
            const newNotifications: UserNotification[] = [];
            for (const manager of managers) {
                if (
                    await notifications.findOne(
                        { userId: manager._id, path: eventPath },
                        { projection: { _id: 1 } },
                    )
                ) {
                    continue;
                }
                newNotifications.push({
                    userId: manager._id,
                    title: 'Kerusakan aset menunggu persetujuan',
                    description:
                        `${createdCase.assetName} (${createdCase.condition}) dari pengembalian ${createdCase.returnRequest.code} menunggu persetujuan di Laporan Kerusakan. Stok baru berkurang setelah disetujui.`,
                    severity: 'warning',
                    href: '/dashboard/pengaduan?tab=menunggu',
                    actorName: options.actorName ?? 'Sistem FAMS',
                    method: '',
                    path: eventPath,
                    status: 'unread',
                    createdAt,
                    readAt: null,
                });
            }
            if (newNotifications.length) {
                await notifications.insertMany(newNotifications);
            }
        }
    }

    return { createdComplaintIds };
}
