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
        let previousStatus: AssetStatus;

        if (assets.every((asset) => asset.status === 'Diproses Peminjam')) {
            operation = 'pickup';
            targets = assets.map((asset) => ({
                asset,
                nextStatus: 'Dipinjam',
            }));
            previousStatus = 'Diproses Peminjam';
        } else {
            const returnInProgress = assets.filter(
                (asset) => asset.status === 'Diproses Pengembalian',
            );
            if (!returnInProgress.length) {
                return errorResponse(
                    assets.some((asset) => asset.status === 'Dipinjam')
                        ? 'Ajukan pengembalian terlebih dahulu. QR hanya dapat dipindai setelah aset berstatus Diproses Pengembalian.'
                        : 'Status aset pada peminjaman ini belum dapat diproses dengan QR.',
                    409,
                );
            }
            if (
                assets.some((asset) => asset.status === 'Diproses Peminjam')
            ) {
                return errorResponse(
                    'Status aset pada peminjaman ini belum konsisten. Periksa data peminjaman sebelum memindai QR.',
                    409,
                );
            }

            const returnRequests = await db
                .collection<ReturnDocument>('returns')
                .find({ borrowingId: borrowing._id })
                .toArray();
            const returnTargets: ScanTarget[] = [];
            for (const asset of returnInProgress) {
                const pendingReturns = returnRequests.flatMap(
                    (returnRequest) =>
                        (returnRequest.assets ?? [])
                            .filter(
                                (returnAsset) =>
                                    returnAsset.id === asset._id.toString() &&
                                    !returnAsset.availableAt &&
                                    !returnAsset.qrProcessedAt,
                            )
                            .map(() => returnRequest),
                );
                if (pendingReturns.length !== 1) {
                    return errorResponse(
                        pendingReturns.length
                            ? 'Aset terhubung ke lebih dari satu pengembalian yang belum selesai. Periksa data pengembalian.'
                            : 'Pengajuan pengembalian untuk aset ini tidak ditemukan.',
                        409,
                    );
                }

                const returnRequest = pendingReturns[0];
                const returnAsset = returnRequest.assets.find(
                    (item) =>
                        item.id === asset._id.toString() &&
                        !item.availableAt &&
                        !item.qrProcessedAt,
                );
                const inspectionCondition =
                    returnAsset?.inspectionCondition;
                if (
                    !returnAsset?.inspectedAt ||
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
                if (asset.condition !== inspectionCondition) {
                    return errorResponse(
                        'Kondisi aset dan hasil pemeriksaan tidak cocok. Periksa ulang data sebelum memindai QR.',
                        409,
                    );
                }
                returnTargets.push({
                    asset,
                    returnRequest,
                    inspectionCondition,
                    nextStatus:
                        inspectionCondition === 'Baik'
                            ? 'Tersedia'
                            : 'Diproses Maintenance',
                });
            }

            operation = 'return';
            targets = returnTargets;
            previousStatus = 'Diproses Pengembalian';
        }

        const updatedAssets: ScanTarget[] = [];
        const updatedReturns: {
            asset: AssetDocument;
            returnRequest: ReturnDocument;
        }[] = [];
        const insertedMaintenanceComplaintIds: ObjectId[] = [];
        const complaintCollection = db.collection('complaints');
        try {
            for (const target of targets) {
                const result = await assetCollection.updateOne(
                    {
                        _id: target.asset._id,
                        status: previousStatus,
                        ...(target.inspectionCondition
                            ? { condition: target.inspectionCondition }
                            : {}),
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
                                status: previousStatus,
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
                      ? 'Pengembalian berhasil diproses. Aset dengan kondisi rusak berstatus Diproses Maintenance dan menunggu persetujuan di Laporan Kerusakan.'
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
                previousStatus,
                status: target.nextStatus,
            })),
        });
    } catch (error) {
        return reportManagementError('borrowing QR scan', error);
    }
}

export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
