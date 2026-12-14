import { withActivity } from '@/lib/server/activity';
import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ObjectId, type Collection } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import {
    ensureAssetDataModel,
    listAssetDisplays,
    type AssetCondition,
    type AssetDocument,
} from '@/lib/server/assets';
import { getDb } from '@/lib/server/db';
import { reportManagementError } from '@/lib/server/management';
import { ensureReturnMaintenanceCases } from '@/lib/server/return-maintenance';
import {
    displayManagedUser,
    type ManagedUserDocument,
} from '@/lib/server/user-management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
type ComplaintPriority = 'Rendah' | 'Sedang' | 'Darurat';
type StoredComplaintPriority = ComplaintPriority | 'Tinggi';

type ComplaintHistoryEvent = {
    status: ComplaintStatus;
    action: string;
    note: string;
    actorId: ObjectId;
    actorName: string;
    createdAt: Date;
};

export type MaintenanceScheduleDocument = {
    startDate: string;
    endDate: string;
    date?: string;
    startTime: string;
    endTime: string;
    technician: string;
    notes: string;
    scheduledBy: ObjectId;
    updatedAt: Date;
};

export type ComplaintDocument = {
    _id: ObjectId;
    code: string;
    userId: ObjectId;
    reporter: string;
    reporterId: string;
    assetId: string;
    assetCode: string;
    assetName: string;
    category: string;
    location: string;
    conditionAtReport: AssetCondition;
    priority: StoredComplaintPriority;
    status: ComplaintStatus;
    title: string;
    description: string;
    reportedAt: Date;
    updatedAt: Date;
    handler: string;
    followUp: string;
    sourceReturnAssetKey?: string;
    maintenanceSchedule?: MaintenanceScheduleDocument;
    history: ComplaintHistoryEvent[];
};

function isComplaintPriority(value: string): value is ComplaintPriority {
    return (
        value === 'Rendah' ||
        value === 'Sedang' ||
        value === 'Darurat'
    );
}

let complaintPriorityMigration: Promise<void> | null = null;

async function ensureComplaintPriorities(
    complaints: Collection<ComplaintDocument>,
) {
    if (!complaintPriorityMigration) {
        complaintPriorityMigration = complaints
            .updateMany(
                { priority: 'Tinggi' },
                { $set: { priority: 'Darurat' } },
            )
            .then(() => undefined)
            .catch((error: unknown) => {
                complaintPriorityMigration = null;
                throw error;
            });
    }

    await complaintPriorityMigration;
}

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

function isManager(role: string) {
    return role === 'admin' || role === 'pengelola';
}

function toIso(value: Date | string) {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
}

function displayComplaint(
    complaint: ComplaintDocument,
    includeReporterId = true,
) {
    return {
        id: complaint._id.toString(),
        code: complaint.code,
        reporter: complaint.reporter,
        ...(includeReporterId
            ? { reporterId: complaint.reporterId }
            : {}),
        assetId: complaint.assetId,
        assetCode: complaint.assetCode,
        assetName: complaint.assetName,
        category: complaint.category,
        location: complaint.location,
        conditionAtReport: complaint.conditionAtReport,
        priority:
            complaint.priority === 'Tinggi'
                ? 'Darurat'
                : complaint.priority,
        status: complaint.status,
        title: complaint.title,
        description: complaint.description,
        reportedAt: toIso(complaint.reportedAt),
        updatedAt: toIso(complaint.updatedAt),
        handler: complaint.handler,
        followUp: complaint.followUp,
        ...(complaint.sourceReturnAssetKey
            ? { sourceReturnAssetKey: complaint.sourceReturnAssetKey }
            : {}),
        maintenanceSchedule: complaint.maintenanceSchedule
            ? {
                  startDate:
                      complaint.maintenanceSchedule.startDate ??
                      complaint.maintenanceSchedule.date ??
                      '',
                  endDate:
                      complaint.maintenanceSchedule.endDate ??
                      complaint.maintenanceSchedule.date ??
                      '',
                  startTime: complaint.maintenanceSchedule.startTime,
                  endTime: complaint.maintenanceSchedule.endTime,
                  technician: complaint.maintenanceSchedule.technician,
                  notes: complaint.maintenanceSchedule.notes,
                  updatedAt: toIso(
                      complaint.maintenanceSchedule.updatedAt,
                  ),
              }
            : null,
        history: (complaint.history ?? []).map((event) => ({
            status: event.status,
            action: event.action,
            note: event.note,
            actor: event.actorName,
            date: toIso(event.createdAt),
        })),
    };
}

function complaintCode() {
    return `ADU-${new Date().getFullYear()}-${randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;
}

async function GETHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return errorResponse(
                'Sesi tidak valid. Silakan masuk kembali.',
                401,
            );
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const manager = isManager(user.role);
        await ensureReturnMaintenanceCases(db, {
            notifyManagers: true,
        });
        const mineOnly =
            new URL(request.url).searchParams.get('scope') === 'mine';
        const userId = new ObjectId(user.id);
        const complaintCollection =
            db.collection<ComplaintDocument>('complaints');
        await ensureComplaintPriorities(complaintCollection);
        const [complaints, assetDocuments] = await Promise.all([
            complaintCollection
                .find(mineOnly ? { userId } : {})
                .sort({ reportedAt: -1 })
                .toArray(),
            db.collection<AssetDocument>('assets').find({}).toArray(),
        ]);
        const reporterIds = Array.from(
            new Set(complaints.map((complaint) => complaint.userId.toString())),
        )
            .filter(ObjectId.isValid)
            .map((id) => new ObjectId(id));
        const reporterProfiles = reporterIds.length
            ? await db
                  .collection<ManagedUserDocument>('users')
                  .find(
                      { _id: { $in: reporterIds } },
                      {
                          projection: {
                              _id: 1,
                              name: 1,
                              email: 1,
                              role: 1,
                              identity_number: 1,
                              avatar: 1,
                              imageUrls: 1,
                              hasAvatar: 1,
                          },
                      },
                  )
                  .toArray()
            : [];
        const reportersById = new Map(
            reporterProfiles.map((profile) => [
                profile._id.toString(),
                displayManagedUser(profile),
            ]),
        );
        const assetDisplays = await listAssetDisplays(db, assetDocuments);
        const assetDisplaysById = new Map(
            assetDisplays.map((asset) => [asset.id, asset]),
        );

        return NextResponse.json({
            canManage: manager,
            complaints: complaints.map((complaint) => {
                const canViewReporterIdentity =
                    manager || complaint.userId.equals(userId);
                const reporter = reportersById.get(
                    complaint.userId.toString(),
                );
                const asset = assetDisplaysById.get(complaint.assetId);
                return {
                    ...displayComplaint(
                        complaint,
                        canViewReporterIdentity,
                    ),
                    reporterImage: reporter?.avatar ?? '',
                    assetImage: asset?.images[0] ?? '',
                    reporterIdentity: canViewReporterIdentity
                        ? reporter?.identityNumber ?? ''
                        : '',
                };
            }),
            reportableAssets: assetDisplays
                .filter(
                    (asset) =>
                        asset.condition === 'Baik' &&
                        asset.status === 'Tersedia',
                )
                .map((asset) => ({
                    id: asset.id,
                    code: asset.code,
                    name: asset.name,
                    category: asset.category,
                    condition: asset.condition,
                })),
        });
    } catch (error) {
        return reportManagementError('complaint listing', error);
    }
}

async function POSTHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return errorResponse(
                'Sesi tidak valid. Silakan masuk kembali.',
                401,
            );
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Data laporan kerusakan tidak valid.', 400);
        }
        const assetId =
            typeof payload === 'object' &&
            payload !== null &&
            'assetId' in payload &&
            typeof payload.assetId === 'string'
                ? payload.assetId
                : '';
        const title =
            typeof payload === 'object' &&
            payload !== null &&
            'title' in payload &&
            typeof payload.title === 'string'
                ? payload.title.trim()
                : '';
        const description =
            typeof payload === 'object' &&
            payload !== null &&
            'description' in payload &&
            typeof payload.description === 'string'
                ? payload.description.trim()
                : '';
        const priority =
            typeof payload === 'object' &&
            payload !== null &&
            'priority' in payload &&
            typeof payload.priority === 'string'
                ? payload.priority
                : '';

        if (
            !ObjectId.isValid(assetId) ||
            title.length < 3 ||
            title.length > 150 ||
            description.length < 5 ||
            description.length > 2000 ||
            !isComplaintPriority(priority)
        ) {
            return errorResponse(
                'Pilih aset dan lengkapi judul, prioritas, serta deskripsi laporan.',
            );
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const [asset, reporter] = await Promise.all([
            db.collection<AssetDocument>('assets').findOne({
                _id: new ObjectId(assetId),
            }),
            db.collection<ManagedUserDocument>('users').findOne(
                { _id: new ObjectId(user.id) },
                {
                    projection: {
                        name: 1,
                        identity_number: 1,
                    },
                },
            ),
        ]);
        if (!asset) {
            return errorResponse('Aset yang dipilih tidak ditemukan.', 404);
        }
        if (!reporter) {
            return errorResponse('Data akun pelapor tidak ditemukan.', 404);
        }
        if (
            asset.condition !== 'Baik' ||
            asset.status !== 'Tersedia'
        ) {
            return errorResponse(
                'Pengajuan pemeliharaan hanya dapat dibuat untuk aset berkondisi Baik dan berstatus Tersedia.',
                409,
            );
        }

        const [displayAsset] = await listAssetDisplays(db, [asset]);
        const now = new Date();
        const collection =
            db.collection<ComplaintDocument>('complaints');
        await collection.createIndex({ code: 1 }, { unique: true });
        const existingActiveComplaint = await collection.findOne({
            assetId: asset._id.toString(),
            status: { $in: ['Menunggu', 'Diproses'] },
        });
        if (existingActiveComplaint) {
            return errorResponse(
                'Aset sudah memiliki pengajuan kerusakan yang masih aktif.',
                409,
            );
        }
        let code = complaintCode();
        while (
            await collection.findOne({ code }, { projection: { _id: 1 } })
        ) {
            code = complaintCode();
        }
        const complaint: ComplaintDocument = {
            _id: new ObjectId(),
            code,
            userId: new ObjectId(user.id),
            reporter: reporter.name || user.name,
            reporterId: reporter.identity_number || user.id,
            assetId: asset._id.toString(),
            assetCode: asset.code,
            assetName: displayAsset.name,
            category: displayAsset.source?.kind || asset.category,
            location: displayAsset.location?.name || '',
            conditionAtReport: asset.condition,
            priority,
            status: 'Menunggu',
            title,
            description,
            reportedAt: now,
            updatedAt: now,
            handler: '',
            followUp: '',
            history: [
                {
                    status: 'Menunggu',
                    action: 'Laporan dibuat',
                    note: 'Laporan kerusakan diterima dan menunggu pemeriksaan administrator atau pengelola.',
                    actorId: new ObjectId(user.id),
                    actorName: reporter.name || user.name,
                    createdAt: now,
                },
            ],
        };
        const claimedAsset = await db
            .collection<AssetDocument>('assets')
            .updateOne(
                {
                    _id: asset._id,
                    status: 'Tersedia',
                    condition: 'Baik',
                },
                {
                    $set: {
                        status: 'Diproses Maintenance',
                        updatedAt: now,
                    },
                },
            );
        if (claimedAsset.modifiedCount !== 1) {
            return errorResponse(
                'Status aset berubah. Muat ulang data dan pilih aset yang masih Tersedia.',
                409,
            );
        }

        try {
            await collection.insertOne(complaint);
        } catch (error) {
            const rollback = await db
                .collection<AssetDocument>('assets')
                .updateOne(
                    {
                        _id: asset._id,
                        status: 'Diproses Maintenance',
                        updatedAt: now,
                    },
                    {
                        $set: {
                            status: 'Tersedia',
                            updatedAt: new Date(),
                        },
                    },
                );
            if (rollback.modifiedCount !== 1) {
                throw new Error(
                    'Pengajuan gagal disimpan dan status aset tidak dapat dipulihkan.',
                    { cause: error },
                );
            }
            throw error;
        }

        return NextResponse.json(
            {
                complaint: {
                    ...displayComplaint(complaint),
                    assetImage: displayAsset.images[0] ?? '',
                },
            },
            { status: 201 },
        );
    } catch (error) {
        return reportManagementError('complaint submission', error);
    }
}
export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
