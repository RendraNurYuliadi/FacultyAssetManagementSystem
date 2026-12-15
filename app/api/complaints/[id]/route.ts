import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import {
    isManagementImageUrl,
    safeExternalImageUrls,
} from '@/lib/server/image-url';
import {
    ensureAssetDataModel,
    type AssetCondition,
    type AssetDocument,
    type AssetStatus,
} from '@/lib/server/assets';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';
import {
    markReturnAssetAvailable,
    rollbackReturnAssetAvailable,
} from '@/lib/server/qr-returns';
import type { ManagedUserDocument } from '@/lib/server/user-management';
import type { ReturnDocument } from '@/lib/server/returns';
import type { ComplaintDocument } from '../route';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };
type ComplaintStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
type ComplaintDecision = Exclude<ComplaintStatus, 'Menunggu'>;
type ComplaintHistoryEvent = ComplaintDocument['history'][number];

function isComplaintDecision(value: string): value is ComplaintDecision {
    return (
        value === 'Diproses' ||
        value === 'Ditolak' ||
        value === 'Selesai'
    );
}

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

function isValidDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

function displayComplaint(complaint: ComplaintDocument) {
    return {
        id: complaint._id.toString(),
        code: complaint.code,
        reporter: complaint.reporter,
        reporterId: complaint.reporterId,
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
        ...(complaint.quantity !== undefined
            ? { quantity: complaint.quantity }
            : {}),
        photos: [
            ...(complaint.photos ?? []).filter(
                (photo) =>
                    isManagementImageUrl(photo, 'complaints') ||
                    isManagementImageUrl(photo, 'returns'),
            ),
            ...safeExternalImageUrls(complaint.imageUrls),
        ].slice(0, 10),
        reportedAt: complaint.reportedAt.toISOString(),
        updatedAt: complaint.updatedAt.toISOString(),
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
                  updatedAt:
                      complaint.maintenanceSchedule.updatedAt.toISOString(),
              }
            : null,
        history: (complaint.history ?? []).map((event) => ({
            status: event.status,
            action: event.action,
            note: event.note,
            actor: event.actorName,
            date: event.createdAt.toISOString(),
        })),
    };
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id) || !ObjectId.isValid(access.user.id)) {
            return errorResponse('ID pengaduan tidak valid.', 400);
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Keputusan pengaduan tidak valid.', 400);
        }
        const status =
            typeof payload === 'object' &&
            payload !== null &&
            'status' in payload &&
            typeof payload.status === 'string'
                ? payload.status
                : '';
        const followUp =
            typeof payload === 'object' &&
            payload !== null &&
            'followUp' in payload &&
            typeof payload.followUp === 'string'
                ? payload.followUp.trim()
                : '';
        const condition =
            typeof payload === 'object' &&
            payload !== null &&
            'condition' in payload
                ? payload.condition
                : undefined;
        const maintenanceSchedule =
            typeof payload === 'object' &&
            payload !== null &&
            'maintenanceSchedule' in payload &&
            typeof payload.maintenanceSchedule === 'object' &&
            payload.maintenanceSchedule !== null
                ? payload.maintenanceSchedule
                : null;
        const scheduleStartDate =
            maintenanceSchedule &&
            'startDate' in maintenanceSchedule &&
            typeof maintenanceSchedule.startDate === 'string'
                ? maintenanceSchedule.startDate
                : '';
        const scheduleEndDate =
            maintenanceSchedule &&
            'endDate' in maintenanceSchedule &&
            typeof maintenanceSchedule.endDate === 'string'
                ? maintenanceSchedule.endDate
                : '';
        const scheduleStartTime =
            maintenanceSchedule &&
            'startTime' in maintenanceSchedule &&
            typeof maintenanceSchedule.startTime === 'string'
                ? maintenanceSchedule.startTime
                : '';
        const scheduleEndTime =
            maintenanceSchedule &&
            'endTime' in maintenanceSchedule &&
            typeof maintenanceSchedule.endTime === 'string'
                ? maintenanceSchedule.endTime
                : '';
        const technician =
            maintenanceSchedule &&
            'technician' in maintenanceSchedule &&
            typeof maintenanceSchedule.technician === 'string'
                ? maintenanceSchedule.technician.trim()
                : '';
        const scheduleNotes =
            maintenanceSchedule &&
            'notes' in maintenanceSchedule &&
            typeof maintenanceSchedule.notes === 'string'
                ? maintenanceSchedule.notes.trim()
                : '';
        const today = new Date().toISOString().slice(0, 10);
        if (
            !isComplaintDecision(status) ||
            followUp.length < 5 ||
            followUp.length > 2000 ||
            (status === 'Selesai' && condition !== 'Baik')
        ) {
            return errorResponse(
                'Lengkapi keputusan dan catatan tindak lanjut. Penyelesaian wajib mengonfirmasi kondisi Baik.',
            );
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const complaints =
            db.collection<ComplaintDocument>('complaints');
        const complaintId = new ObjectId(id);
        const complaint = await complaints.findOne({ _id: complaintId });
        if (!complaint) {
            return errorResponse('Pengaduan tidak ditemukan.', 404);
        }
        if (
            complaint.sourceReturnAssetKey &&
            status === 'Ditolak' &&
            condition !== 'Baik'
        ) {
            return errorResponse(
                'Kondisi aset wajib dikonfirmasi menjadi Baik sebelum pengajuan QR ditolak.',
            );
        }
        const allowedTransition =
            (complaint.status === 'Menunggu' &&
                (status === 'Diproses' || status === 'Ditolak')) ||
            (complaint.status === 'Diproses' &&
                (status === 'Diproses' || status === 'Selesai'));
        if (!allowedTransition) {
            return errorResponse(
                'Perubahan status pengaduan tidak sesuai alur.',
                409,
            );
        }

        const assets = db.collection<AssetDocument>('assets');
        const assetId = new ObjectId(complaint.assetId);
        const asset = await assets.findOne({ _id: assetId });
        if (!asset) {
            return errorResponse('Aset terkait tidak ditemukan.', 404);
        }

        let nextAssetStatus: AssetStatus | null = null;
        let nextAssetCondition: AssetCondition = asset.condition;
        const isReturnDamageCase = Boolean(complaint.sourceReturnAssetKey);
        const totalAssetQuantity =
            asset.category === 'Ruangan' ? 1 : asset.quantity;
        let maintenanceQuantity =
            complaint.quantity ?? totalAssetQuantity;
        let returnEvidence: ReturnDocument | null = null;
        if (complaint.sourceReturnAssetKey) {
            const [returnId, returnAssetId] =
                complaint.sourceReturnAssetKey.split(':');
            if (ObjectId.isValid(returnId)) {
                returnEvidence = await db
                    .collection<ReturnDocument>('returns')
                    .findOne(
                        { _id: new ObjectId(returnId) },
                        {
                            projection: {
                                assets: 1,
                                photos: 1,
                                imageUrls: 1,
                            },
                        },
                    );
                const returnedAsset = returnEvidence?.assets.find(
                    (item) => item.id === returnAssetId,
                );
                maintenanceQuantity =
                    returnedAsset?.quantity ??
                    complaint.quantity ??
                    totalAssetQuantity;
            }
        }
        const maintenanceCoversWholeAsset =
            maintenanceQuantity >= totalAssetQuantity;
        const isStartingMaintenance =
            complaint.status === 'Menunggu' && status === 'Diproses';
        const updatingProgress =
            complaint.status === 'Diproses' && status === 'Diproses';
        let nextMaintenanceSchedule:
            | ComplaintDocument['maintenanceSchedule']
            | undefined;
        if (status === 'Ditolak') {
            const allowedRejectionStatuses = isReturnDamageCase
                ? [
                      'Diproses Maintenance',
                      'Diproses Pengembalian',
                      'Maintenance',
                      'Tersedia',
                  ]
                : ['Diproses Maintenance', 'Tersedia'];
            if (
                (isReturnDamageCase && asset.status === 'Tidak Aktif') ||
                (!isReturnDamageCase &&
                    !allowedRejectionStatuses.includes(asset.status))
            ) {
                return errorResponse(
                    'Status aset berubah sebelum pengajuan ditolak. Muat ulang data sebelum mencoba lagi.',
                    409,
                );
            }
            nextAssetStatus = 'Tersedia';
            if (isReturnDamageCase) {
                if (condition !== 'Baik') {
                    return errorResponse(
                        'Kondisi aset wajib dikonfirmasi menjadi Baik sebelum pengajuan QR ditolak.',
                    );
                }
                if (maintenanceCoversWholeAsset) {
                    nextAssetCondition = 'Baik';
                }
            }
        } else if (isStartingMaintenance) {
            const allowedMaintenanceStartStatuses = isReturnDamageCase
                ? [
                      'Diproses Maintenance',
                      'Diproses Pengembalian',
                      'Maintenance',
                  ]
                : ['Diproses Maintenance', 'Tersedia'];
            if (
                isReturnDamageCase
                    ? asset.status === 'Tidak Aktif'
                    : !allowedMaintenanceStartStatuses.includes(
                          asset.status,
                      ) || asset.status === 'Tidak Aktif'
            ) {
                return errorResponse(
                    'Aset sudah berubah atau tidak lagi memenuhi syarat untuk maintenance.',
                    409,
                );
            }
            if (
                !Number.isInteger(maintenanceQuantity) ||
                maintenanceQuantity < 1 ||
                maintenanceQuantity > totalAssetQuantity
            ) {
                return errorResponse(
                    'Jumlah unit maintenance tidak valid. Muat ulang data sebelum mencoba lagi.',
                    409,
                );
            }
            const [availability] = await getBorrowingAssetAvailability(
                db,
                undefined,
                [assetId],
            );
            if (
                !availability ||
                availability.availableQuantity < maintenanceQuantity
            ) {
                return errorResponse(
                    `Jumlah unit yang akan di-maintenance melebihi stok tersedia saat ini${availability ? ` (${availability.availableQuantity} unit tersedia)` : ''}.`,
                    409,
                );
            }
            if (
                !isValidDate(scheduleStartDate) ||
                !isValidDate(scheduleEndDate) ||
                scheduleStartDate < today ||
                scheduleEndDate < scheduleStartDate ||
                !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(scheduleStartTime) ||
                !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(scheduleEndTime) ||
                (scheduleEndDate === scheduleStartDate &&
                    scheduleEndTime <= scheduleStartTime) ||
                technician.length < 2 ||
                technician.length > 120 ||
                scheduleNotes.length > 1000
            ) {
                return errorResponse(
                    'Jadwal tanggal, jam, teknisi, dan catatan pemeliharaan wajib valid.',
                );
            }
            nextMaintenanceSchedule = {
                startDate: scheduleStartDate,
                endDate: scheduleEndDate,
                startTime: scheduleStartTime,
                endTime: scheduleEndTime,
                technician,
                notes: scheduleNotes,
                scheduledBy: new ObjectId(access.user.id),
                updatedAt: new Date(),
            };
            nextAssetStatus = 'Maintenance';
        } else if (
            updatingProgress &&
            !isReturnDamageCase &&
            asset.status !== 'Maintenance'
        ) {
            return errorResponse(
                'Aset tidak lagi berstatus Maintenance. Muat ulang data sebelum memperbarui progres.',
                409,
            );
        } else if (status === 'Selesai') {
            if (!isReturnDamageCase && asset.status !== 'Maintenance') {
                return errorResponse(
                    'Aset harus berstatus Maintenance sebelum perbaikan diselesaikan.',
                    409,
                );
            }
            nextAssetStatus = 'Tersedia';
            if (maintenanceCoversWholeAsset) {
                nextAssetCondition = 'Baik';
            }
        }

        const now = new Date();
        const user = await db
            .collection<ManagedUserDocument>('users')
            .findOne(
                { _id: new ObjectId(access.user.id) },
                { projection: { name: 1 } },
            );
        const actorName = user?.name || access.user.name;
        const action =
            status === 'Diproses'
                ? isStartingMaintenance
                    ? 'Disetujui dan jadwal maintenance ditetapkan'
                    : 'Progres maintenance diperbarui'
                : status === 'Ditolak'
                  ? 'Laporan ditolak'
                  : 'Perbaikan selesai dan aset tersedia';
        const scheduleNote = nextMaintenanceSchedule
            ? [
                  `Jadwal: ${nextMaintenanceSchedule.startDate} ${nextMaintenanceSchedule.startTime} sampai ${nextMaintenanceSchedule.endDate} ${nextMaintenanceSchedule.endTime}`,
                  `Teknisi: ${nextMaintenanceSchedule.technician}`,
                  nextMaintenanceSchedule.notes,
              ]
                  .filter(Boolean)
                  .join(' · ')
            : '';
        const event: ComplaintHistoryEvent = {
            status,
            action,
            note: [
                followUp,
                scheduleNote,
                status === 'Ditolak' && isReturnDamageCase
                    ? `Kondisi aset ditetapkan menjadi ${nextAssetCondition}.`
                    : '',
            ]
                .filter(Boolean)
                .join(' · '),
            actorId: new ObjectId(access.user.id),
            actorName,
            createdAt: now,
        };

        let assetChanged = false;
        if (nextAssetStatus) {
            const result = await assets.updateOne(
                {
                    _id: assetId,
                    status: asset.status,
                    condition: asset.condition,
                },
                {
                    $set: {
                        status: nextAssetStatus,
                        condition: nextAssetCondition,
                        updatedAt: now,
                    },
                },
            );
            if (result.modifiedCount !== 1) {
                return errorResponse(
                    'Kondisi atau status aset berubah. Muat ulang data sebelum mencoba lagi.',
                    409,
                );
            }
            assetChanged = true;
        }

        const rollbackAsset = async () => {
            if (!assetChanged || !nextAssetStatus) return;
            const rollback = await assets.updateOne(
                {
                    _id: assetId,
                    status: nextAssetStatus,
                    condition: nextAssetCondition,
                    updatedAt: now,
                },
                {
                    $set: {
                        status: asset.status,
                        condition: asset.condition,
                        updatedAt: new Date(),
                    },
                },
            );
            if (rollback.modifiedCount !== 1) {
                throw new Error(
                    'Pengaduan gagal diperbarui dan status aset tidak dapat dipulihkan.',
                );
            }
        };
        const releasesQrAsset =
            isReturnDamageCase &&
            (status === 'Ditolak' || status === 'Selesai');
        let returnAvailabilityChanged = false;
        const rollbackReturnAvailability = async () => {
            if (
                !returnAvailabilityChanged ||
                !complaint.sourceReturnAssetKey
            ) {
                return;
            }
            const rolledBack = await rollbackReturnAssetAvailable(
                db,
                complaint.sourceReturnAssetKey,
                now,
                new ObjectId(access.user.id),
            );
            if (!rolledBack) {
                throw new Error(
                    'Waktu ketersediaan aset pada pengembalian tidak dapat dipulihkan.',
                );
            }
        };
        const rollbackDecisionState = async (originalError?: unknown) => {
            const rollbackErrors: unknown[] = [];
            try {
                await rollbackReturnAvailability();
            } catch (error) {
                rollbackErrors.push(error);
            }
            try {
                await rollbackAsset();
            } catch (error) {
                rollbackErrors.push(error);
            }
            if (rollbackErrors.length) {
                throw new Error(
                    'Keputusan pengaduan gagal dan sebagian data tidak dapat dipulihkan.',
                    {
                        cause: new AggregateError(
                            originalError === undefined
                                ? rollbackErrors
                                : [originalError, ...rollbackErrors],
                        ),
                    },
                );
            }
        };
        if (releasesQrAsset && complaint.sourceReturnAssetKey) {
            try {
                const markedAvailable = await markReturnAssetAvailable(
                    db,
                    complaint.sourceReturnAssetKey,
                    now,
                    new ObjectId(access.user.id),
                );
                if (!markedAvailable) {
                    await rollbackAsset();
                    return errorResponse(
                        'Waktu ketersediaan pengembalian sudah berubah. Muat ulang data sebelum mencoba lagi.',
                        409,
                    );
                }
                returnAvailabilityChanged = true;
            } catch (error) {
                await rollbackDecisionState(error);
                throw error;
            }
        }
        let result;
        try {
            result = await complaints.updateOne(
                { _id: complaintId, status: complaint.status },
                {
                    $set: {
                        status,
                        handler: actorName,
                        followUp,
                        quantity: maintenanceQuantity,
                        ...(complaint.photos?.length
                            ? {}
                            : {
                                  photos: returnEvidence?.photos ?? [],
                                  imageUrls:
                                      returnEvidence?.imageUrls ?? [],
                              }),
                        updatedAt: now,
                        ...(nextMaintenanceSchedule
                            ? { maintenanceSchedule: nextMaintenanceSchedule }
                            : {}),
                    },
                    $push: { history: event },
                },
            );
        } catch (error) {
            await rollbackDecisionState(error);
            throw error;
        }
        if (result.modifiedCount !== 1) {
            await rollbackDecisionState();
            return errorResponse(
                'Pengaduan sudah berubah. Muat ulang data sebelum mencoba lagi.',
                409,
            );
        }

        return NextResponse.json({
            complaint: displayComplaint({
                ...complaint,
                status,
                handler: actorName,
                followUp,
                quantity: maintenanceQuantity,
                photos: complaint.photos?.length
                    ? complaint.photos
                    : returnEvidence?.photos ?? [],
                imageUrls: complaint.imageUrls?.length
                    ? complaint.imageUrls
                    : returnEvidence?.imageUrls ?? [],
                ...(nextMaintenanceSchedule
                    ? { maintenanceSchedule: nextMaintenanceSchedule }
                    : {}),
                updatedAt: now,
                history: [...(complaint.history ?? []), event],
            }),
        });
    } catch (error) {
        return reportManagementError('complaint decision', error);
    }
}
export const PATCH = withActivity(PATCHHandler);
