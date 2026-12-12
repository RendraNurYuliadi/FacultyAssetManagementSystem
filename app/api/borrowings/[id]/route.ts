import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId, type Collection, type Filter } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import {
    displayBorrowing,
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import {
    ensureAssetDataModel,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = {
    params: Promise<{ id: string }>;
};

type ManagedAssetStatus = 'Tersedia' | 'Diproses Peminjam';
type AssetStatusChange = {
    assetId: ObjectId;
    from: ManagedAssetStatus;
    to: ManagedAssetStatus;
};

async function rollbackAssetStatusChanges(
    assets: Collection<AssetDocument>,
    changes: AssetStatusChange[],
) {
    for (const change of [...changes].reverse()) {
        const result = await assets.updateOne(
            { _id: change.assetId, status: change.to },
            {
                $set: {
                    status: change.from,
                    updatedAt: new Date(),
                },
            },
        );
        if (result.modifiedCount !== 1) {
            throw new Error(
                'Status aset tidak dapat dipulihkan setelah perubahan pengajuan gagal.',
            );
        }
    }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'Data peminjaman tidak valid.' },
                { status: 400 },
            );
        }

        const db = await getDb();
        const borrowings = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        const borrowing = await borrowings.findOne({
            _id: new ObjectId(id),
            userId: new ObjectId(user.id),
        });
        if (!borrowing) {
            return NextResponse.json(
                { message: 'Data peminjaman tidak ditemukan.' },
                { status: 404 },
            );
        }
        if (borrowing.approvalStatus !== 'Menunggu Persetujuan') {
            return NextResponse.json(
                {
                    message:
                        'Hanya pengajuan yang masih menunggu persetujuan yang dapat dibatalkan.',
                },
                { status: 409 },
            );
        }

        const result = await borrowings.updateOne(
            {
                _id: borrowing._id,
                userId: new ObjectId(user.id),
                approvalStatus: 'Menunggu Persetujuan',
            },
            {
                $set: {
                    approvalStatus: 'Dibatalkan',
                    updatedAt: new Date(),
                },
            },
        );
        if (result.modifiedCount !== 1) {
            return NextResponse.json(
                {
                    message:
                        'Status pengajuan berubah. Muat ulang data lalu coba lagi.',
                },
                { status: 409 },
            );
        }

        const assetIds = Array.from(
            new Set((borrowing.assets ?? []).map((asset) => asset.id)),
        )
            .filter((assetId) => ObjectId.isValid(assetId))
            .map((assetId) => new ObjectId(assetId));
        const assets = db.collection<AssetDocument>('assets');
        const assetStatusChanges: AssetStatusChange[] = [];
        let cancellationRestored = false;
        const restoreCancellation = async () => {
            if (cancellationRestored) return;
            await rollbackAssetStatusChanges(assets, assetStatusChanges);
            assetStatusChanges.length = 0;
            const rollback = await borrowings.updateOne(
                {
                    _id: borrowing._id,
                    userId: new ObjectId(user.id),
                    approvalStatus: 'Dibatalkan',
                },
                {
                    $set: {
                        approvalStatus: 'Menunggu Persetujuan',
                        updatedAt: new Date(),
                    },
                },
            );
            if (rollback.modifiedCount !== 1) {
                throw new Error(
                    'Status pengajuan tidak dapat dipulihkan setelah pembatalan gagal.',
                );
            }
            cancellationRestored = true;
        };
        try {
            const requestedAssets = await assets
                .find({ _id: { $in: assetIds } })
                .toArray();
            if (
                requestedAssets.some(
                    (asset) =>
                        asset.status !== 'Tersedia' &&
                        asset.status !== 'Diproses Peminjam',
                )
            ) {
                await restoreCancellation();
                return NextResponse.json(
                    {
                        message:
                            'Salah satu aset sudah berubah status. Muat ulang data sebelum membatalkan pengajuan.',
                    },
                    { status: 409 },
                );
            }
            for (const asset of requestedAssets) {
                if (asset.status !== 'Diproses Peminjam') continue;
                const update = await assets.updateOne(
                    { _id: asset._id, status: 'Diproses Peminjam' },
                    {
                        $set: {
                            status: 'Tersedia',
                            updatedAt: new Date(),
                        },
                    },
                );
                if (update.modifiedCount !== 1) {
                    await restoreCancellation();
                    return NextResponse.json(
                        {
                            message:
                                'Status aset berubah. Muat ulang data sebelum membatalkan pengajuan.',
                        },
                        { status: 409 },
                    );
                }
                assetStatusChanges.push({
                    assetId: asset._id,
                    from: 'Diproses Peminjam',
                    to: 'Tersedia',
                });
            }
        } catch (error) {
            await restoreCancellation();
            throw error;
        }

        return NextResponse.json({
            borrowing: displayBorrowing({
                ...borrowing,
                approvalStatus: 'Dibatalkan',
                updatedAt: new Date(),
            }),
        });
    } catch (error) {
        return reportManagementError('borrowing cancellation', error);
    }
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'Data peminjaman tidak valid.' },
                { status: 400 },
            );
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return NextResponse.json(
                { message: 'Keputusan persetujuan tidak valid.' },
                { status: 400 },
            );
        }
        if (
            typeof payload !== 'object' ||
            payload === null ||
            !('approvalStatus' in payload) ||
            (payload.approvalStatus !== 'Disetujui' &&
                payload.approvalStatus !== 'Tidak Disetujui')
        ) {
            return NextResponse.json(
                { message: 'Status persetujuan tidak valid.' },
                { status: 422 },
            );
        }

        const db = await getDb();
        const borrowings = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        await ensureAssetDataModel(db);
        const approvalStatus = payload.approvalStatus;
        const pendingFilter: Filter<BorrowingDocument> = {
            _id: new ObjectId(id),
            approvalStatus: 'Menunggu Persetujuan',
        };
        const borrowing = await borrowings.findOne(pendingFilter);
        if (!borrowing) {
            return NextResponse.json(
                {
                    message: 'Pengajuan tidak ditemukan atau sudah diproses.',
                },
                { status: 409 },
            );
        }

        const reviewedAt = new Date();
        const assetIds = Array.from(
            new Set((borrowing.assets ?? []).map((asset) => asset.id)),
        )
            .filter((assetId) => ObjectId.isValid(assetId))
            .map((assetId) => new ObjectId(assetId));
        const assets = db.collection<AssetDocument>('assets');
        const requestedAssets = await assets
            .find({ _id: { $in: assetIds } })
            .toArray();
        if (
            requestedAssets.length !== assetIds.length ||
            requestedAssets.some(
                (asset) =>
                    asset.status !== 'Tersedia' &&
                    asset.status !== 'Diproses Peminjam',
            )
        ) {
            return NextResponse.json(
                {
                    message:
                        'Salah satu aset sudah tidak tersedia. Perbarui data aset sebelum memproses pengajuan.',
                },
                { status: 409 },
            );
        }

        const fromStatus: ManagedAssetStatus =
            approvalStatus === 'Disetujui'
                ? 'Tersedia'
                : 'Diproses Peminjam';
        const toStatus: ManagedAssetStatus =
            approvalStatus === 'Disetujui'
                ? 'Diproses Peminjam'
                : 'Tersedia';
        const assetStatusChanges: AssetStatusChange[] = [];
        for (const asset of requestedAssets) {
            if (asset.status !== fromStatus) continue;
            const result = await assets.updateOne(
                { _id: asset._id, status: fromStatus },
                {
                    $set: {
                        status: toStatus,
                        updatedAt: reviewedAt,
                    },
                },
            );
            if (result.modifiedCount !== 1) {
                await rollbackAssetStatusChanges(
                    assets,
                    assetStatusChanges,
                );
                assetStatusChanges.length = 0;
                return NextResponse.json(
                    {
                        message:
                            'Status aset berubah. Muat ulang data sebelum memproses pengajuan.',
                    },
                    { status: 409 },
                );
            }
            assetStatusChanges.push({
                assetId: asset._id,
                from: fromStatus,
                to: toStatus,
            });
        }

        const result = await borrowings.updateOne(
            pendingFilter,
            {
                $set: {
                    approvalStatus,
                    reviewedBy: new ObjectId(access.user.id),
                    reviewedAt,
                    updatedAt: reviewedAt,
                },
            },
        );
        if (result.modifiedCount !== 1) {
            await rollbackAssetStatusChanges(assets, assetStatusChanges);
            return NextResponse.json(
                {
                    message:
                        'Pengajuan sudah diproses pengguna lain. Muat ulang data.',
                },
                { status: 409 },
            );
        }

        return NextResponse.json({
            borrowing: displayBorrowing({
                ...borrowing,
                approvalStatus,
                reviewedBy: new ObjectId(access.user.id),
                reviewedAt,
                updatedAt: reviewedAt,
            }),
        });
    } catch (error) {
        return reportManagementError('borrowing approval decision', error);
    }
}
export const DELETE = withActivity(DELETEHandler);
export const PATCH = withActivity(PATCHHandler);
