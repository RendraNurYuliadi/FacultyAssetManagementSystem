import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import {
    ensureAssetDataModel,
    type AssetCondition,
    type AssetStatus,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from '@/lib/server/returns';
import {
    markQrReturnProcessed,
    rollbackQrReturnProcessed,
} from '@/lib/server/qr-returns';
import { ensureReturnMaintenanceCases } from '@/lib/server/return-maintenance';
import { BORROWING_QR_PREFIX } from '@/lib/borrowing-qr';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';
import { getQrReadyBorrowings } from '@/lib/server/qr-ready-borrowings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ScanTarget = {
    asset: AssetDocument;
    returnRequest?: ReturnDocument;
    inspectionCondition?: AssetCondition;
    nextStatus: AssetStatus;
};

class ScanConflictError extends Error {}

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

async function GETHandler() {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const db = await getDb();
        const readyBorrowings = await getQrReadyBorrowings(db);
        return NextResponse.json({ readyBorrowings });
    } catch (error) {
        return reportManagementError('ready borrowing QR list', error);
    }
}

async function POSTHandler(request: Request) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;
        if (!ObjectId.isValid(access.user.id)) {
            return errorResponse('Identitas pengelola tidak valid.', 401);
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Data QR peminjaman tidak valid.', 400);
        }
        const qrPayload =
            typeof payload === 'object' &&
            payload !== null &&
            'payload' in payload &&
            typeof payload.payload === 'string'
                ? payload.payload.trim()
                : '';
        if (
            !qrPayload.startsWith(BORROWING_QR_PREFIX) ||
            qrPayload.length > 100
        ) {
            return errorResponse('QR peminjaman tidak valid.');
        }

        const borrowingId = qrPayload.slice(BORROWING_QR_PREFIX.length);
        if (!ObjectId.isValid(borrowingId)) {
            return errorResponse('QR peminjaman tidak valid.');
        }

        const db = await getDb();
        const borrowingCollection =
            db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowingCollection);
        await Promise.all([
            ensureAssetDataModel(db),
            ensureReturnDataModel(db),
        ]);

        const borrowing = await borrowingCollection.findOne({
            _id: new ObjectId(borrowingId),
        });
        if (!borrowing) {
            return errorResponse('Data peminjaman tidak ditemukan.', 404);
        }
        if (borrowing.approvalStatus !== 'Disetujui') {
            return errorResponse(
                'QR hanya dapat dipindai setelah pengajuan peminjaman disetujui.',
                409,
            );
        }

        const assetIds = Array.from(
            new Set((borrowing.assets ?? []).map((asset) => asset.id)),
        );
        if (
            !assetIds.length ||
            assetIds.some((assetId) => !ObjectId.isValid(assetId))
        ) {
            return errorResponse(
                'Pengajuan ini tidak memiliki data aset yang valid.',
                409,
            );
        }

        const assetCollection = db.collection<AssetDocument>('assets');
        const assetDocuments = await assetCollection
            .find({
                _id: {
                    $in: assetIds.map((assetId) => new ObjectId(assetId)),
                },
            })
            .toArray();
        if (assetDocuments.length !== assetIds.length) {
            return errorResponse(
                'Satu atau beberapa aset pada pengajuan tidak ditemukan.',
                409,
            );
        }
        const assetsById = new Map(
            assetDocuments.map((asset) => [asset._id.toString(), asset]),
        );
        const borrowingAssets = assetIds.map((assetId) =>
            assetsById.get(assetId),
        );
        if (borrowingAssets.some((asset) => !asset)) {
            return errorResponse(
                'Data aset pada pengajuan tidak lengkap.',
                409,
            );
        }
        const assets = borrowingAssets.filter(
            (asset): asset is AssetDocument => asset !== undefined,
        );
        const snapshotsByAssetId = new Map(
            (borrowing.assets ?? []).map((asset) => [asset.id, asset]),
        );

        const now = new Date();
        let operation: 'pickup' | 'return';
        let targets: ScanTarget[];
        const returnRequests = await db
            .collection<ReturnDocument>('returns')
            .find({ borrowingId: borrowing._id })
            .toArray();
        const pendingReturns = returnRequests.flatMap((returnRequest) =>
            (returnRequest.assets ?? [])
                .filter(
                    (returnAsset) =>
                        !returnAsset.availableAt && !returnAsset.qrProcessedAt,
                )
                .map((returnAsset) => ({ returnRequest, returnAsset })),
        );

        if (pendingReturns.length) {
            const returnTargets: ScanTarget[] = [];
            for (const { returnRequest, returnAsset } of pendingReturns) {
                const asset = assetsById.get(returnAsset.id);
                const inspectionCondition = returnAsset.inspectionCondition;
                if (
                    !asset ||
                    !returnAsset.inspectedAt ||
                    !inspectionCondition ||
                    !['Baik', 'Rusak Ringan', 'Rusak Berat'].includes(
                        inspectionCondition,
                    )
                ) {
                    return errorResponse(
                        'Periksa kondisi semua aset yang dikembalikan sebelum memindai QR.',
                        409,
                    );
                }
                returnTargets.push({
                    asset,
                    returnRequest,
                    inspectionCondition,
                    nextStatus:
                        asset.status === 'Maintenance' ||
                        asset.status === 'Diproses Maintenance'
                            ? asset.status
                            : 'Tersedia',
                });
            }

            operation = 'return';
            targets = returnTargets;
        } else {
            if (borrowing.pickedUpAt) {
                return errorResponse(
                    'Serah-terima peminjaman ini sudah diproses.',
                    409,
                );
            }
            if (assets.some((asset) => asset.status === 'Tidak Aktif')) {
                return errorResponse(
                    'Aset tidak aktif dan tidak dapat diserahterimakan.',
                    409,
                );
            }
            const requestedAssets = borrowing.assets ?? [];
            const availability = await getBorrowingAssetAvailability(
                db,
                {
                    start: borrowing.borrowDate,
                    startTime: borrowing.startTime,
                    end: borrowing.returnDate || borrowing.endDate,
                    endTime: '23:59',
                },
                assets.map((asset) => asset._id),
                borrowing._id,
            );
            const availabilityById = new Map(
                availability.map((asset) => [asset.id, asset]),
            );
            if (
                requestedAssets.some(
                    (requested) =>
                        (availabilityById.get(requested.id)
                            ?.availableQuantity ?? 0) < requested.quantity,
                )
            ) {
                return errorResponse(
                    'Ketersediaan aset berubah setelah persetujuan. Hubungi pengelola sebelum melanjutkan serah-terima.',
                    409,
                );
            }
            operation = 'pickup';
            targets = assets.map((asset) => ({
                asset,
                nextStatus:
                    asset.status === 'Diproses Maintenance' ||
                    asset.status === 'Maintenance'
                        ? asset.status
                        : 'Dipinjam',
            }));
        }

        const updatedAssets: ScanTarget[] = [];
        const updatedReturns: {
            asset: AssetDocument;
            returnRequest: ReturnDocument;
        }[] = [];
        const insertedMaintenanceComplaintIds: ObjectId[] = [];
        const complaintCollection = db.collection('complaints');
        const pickupActorId = new ObjectId(access.user.id);
        let pickupMarked = false;
        try {
            if (operation === 'pickup') {
                const markedPickup = await borrowingCollection.updateOne(
                    {
                        _id: borrowing._id,
                        approvalStatus: 'Disetujui',
                        pickedUpAt: { $exists: false },
                    },
                    {
                        $set: {
                            pickedUpAt: now,
                            pickedUpBy: pickupActorId,
                            updatedAt: now,
                        },
                    },
                );
                if (markedPickup.modifiedCount !== 1) {
                    throw new ScanConflictError(
                        'Serah-terima peminjaman sudah diproses. Muat ulang data sebelum memindai kembali.',
                    );
                }
                pickupMarked = true;
            }

            for (const target of targets) {
                const result = await assetCollection.updateOne(
                    {
                        _id: target.asset._id,
                        status: target.asset.status,
                    },
                    {
                        $set: {
                            status: target.nextStatus,
                            updatedAt: now,
                        },
                    },
                );
                if (result.modifiedCount !== 1) {
                    throw new ScanConflictError(
                        'Status salah satu aset berubah. Muat ulang data sebelum memindai kembali.',
                    );
                }
                updatedAssets.push(target);

                if (target.returnRequest && target.inspectionCondition) {
                    const markedProcessed = await markQrReturnProcessed(
                        db,
                        target.returnRequest._id,
                        target.asset._id.toString(),
                        target.inspectionCondition,
                        now,
                        new ObjectId(access.user.id),
                    );
                    if (!markedProcessed) {
                        throw new ScanConflictError(
                            'Data pengembalian berubah. Muat ulang lalu pindai kembali.',
                        );
                    }
                    updatedReturns.push({
                        asset: target.asset,
                        returnRequest: target.returnRequest,
                    });
                }
            }

            if (updatedReturns.length) {
                const processedReturnIds = Array.from(
                    new Map(
                        updatedReturns.map(({ returnRequest }) => [
                            returnRequest._id.toString(),
                            returnRequest._id,
                        ]),
                    ).values(),
                );
                const maintenanceCases =
                    await ensureReturnMaintenanceCases(db, {
                        returnIds: processedReturnIds,
                        actorId: new ObjectId(access.user.id),
                        actorName: access.user.name,
                    });
                insertedMaintenanceComplaintIds.push(
                    ...maintenanceCases.createdComplaintIds,
                );
            }
        } catch (error) {
            const rollbackErrors: unknown[] = [];
            if (insertedMaintenanceComplaintIds.length) {
                try {
                    const rollback = await complaintCollection.deleteMany({
                        _id: { $in: insertedMaintenanceComplaintIds },
                    });
                    if (
                        rollback.deletedCount !==
                        insertedMaintenanceComplaintIds.length
                    ) {
                        throw new Error(
                            'Laporan maintenance tidak dapat dipulihkan setelah pemindaian QR gagal.',
                        );
                    }
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            for (const target of [...updatedReturns].reverse()) {
                try {
                    await rollbackQrReturnProcessed(
                        db,
                        target.returnRequest._id,
                        target.asset._id.toString(),
                        now,
                        new ObjectId(access.user.id),
                        true,
                    );
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            for (const target of [...updatedAssets].reverse()) {
                try {
                    const rollback = await assetCollection.updateOne(
                        {
                            _id: target.asset._id,
                            status: target.nextStatus,
                            updatedAt: now,
                        },
                        {
                            $set: {
                                status: target.asset.status,
                                updatedAt: new Date(),
                            },
                        },
                    );
                    if (rollback.modifiedCount !== 1) {
                        throw new Error(
                            'Status aset tidak dapat dipulihkan setelah pemindaian QR gagal.',
                        );
                    }
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            if (pickupMarked) {
                try {
                    const rollback = await borrowingCollection.updateOne(
                        {
                            _id: borrowing._id,
                            pickedUpAt: now,
                            pickedUpBy: pickupActorId,
                        },
                        {
                            $unset: {
                                pickedUpAt: '',
                                pickedUpBy: '',
                            },
                            $set: { updatedAt: new Date() },
                        },
                    );
                    if (rollback.modifiedCount !== 1) {
                        throw new Error(
                            'Serah-terima tidak dapat dipulihkan setelah pemindaian QR gagal.',
                        );
                    }
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            if (rollbackErrors.length) {
                throw new Error(
                    'Pemindaian QR gagal dan sebagian data tidak dapat dipulihkan.',
                    { cause: new AggregateError([error, ...rollbackErrors]) },
                );
            }
            if (error instanceof ScanConflictError) {
                return errorResponse(error.message, 409);
            }
            throw error;
        }

        return NextResponse.json({
            operation,
            message:
                operation === 'pickup'
                    ? 'Peminjaman berhasil diproses. Status aset berubah menjadi Dipinjam.'
                    : targets.some(
                            (target) =>
                                target.inspectionCondition &&
                                target.inspectionCondition !== 'Baik',
                        )
                      ? 'Pengembalian berhasil diproses. Aset dengan kondisi rusak menunggu persetujuan maintenance; stoknya baru berkurang setelah disetujui.'
                      : 'Pengembalian berhasil diproses. Status aset diperbarui sesuai kondisi pemeriksaan.',
            borrowingCode: borrowing.code,
            assets: targets.map((target) => ({
                id: target.asset._id.toString(),
                code:
                    snapshotsByAssetId.get(target.asset._id.toString())?.code ??
                    target.asset.code,
                name:
                    snapshotsByAssetId.get(target.asset._id.toString())?.name ||
                    target.asset.name ||
                    target.asset.code,
                previousStatus: target.asset.status,
                status: target.nextStatus,
            })),
        });
    } catch (error) {
        return reportManagementError('borrowing QR scan', error);
    }
}

export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
