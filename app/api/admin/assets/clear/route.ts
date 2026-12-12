import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import {
    requireAdmin,
    requireClearConfirmation,
    reportManagementError,
} from '@/lib/server/management';
import {
    ensureAssetDataModel,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ActiveComplaintDocument = {
    _id: ObjectId;
    assetId: string;
    status: 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
};

async function DELETEHandler(request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const confirmation = await requireClearConfirmation(request);
        if (confirmation) return confirmation;

        const db = await getDb();
        await ensureAssetDataModel(db);
        const assets = db.collection<AssetDocument>('assets');
        const existingAssets = await assets
            .find(
                {},
                {
                    projection: {
                        _id: 1,
                        status: 1,
                    },
                },
            )
            .toArray();
        if (!existingAssets.length) {
            return NextResponse.json({ deletedCount: 0 });
        }

        const assetIds = existingAssets.map((asset) => asset._id.toString());
        const borrowings =
            db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        const pendingBorrowing = await borrowings.findOne(
            {
                approvalStatus: 'Menunggu Persetujuan',
                'assets.id': { $in: assetIds },
            },
            { projection: { _id: 1 } },
        );
        const activeComplaint = await db
            .collection<ActiveComplaintDocument>('complaints')
            .findOne(
                {
                    assetId: { $in: assetIds },
                    status: { $in: ['Menunggu', 'Diproses'] },
                },
                { projection: { _id: 1 } },
            );
        const unavailableAsset = existingAssets.some(
            (asset) => asset.status !== 'Tersedia',
        );
        if (pendingBorrowing || activeComplaint || unavailableAsset) {
            return NextResponse.json(
                {
                    message:
                        'Semua aset harus berstatus Tersedia dan tidak memiliki pengajuan peminjaman atau kerusakan aktif agar dapat dibersihkan.',
                },
                { status: 409 },
            );
        }

        const result = await assets.deleteMany({
            _id: { $in: existingAssets.map((asset) => asset._id) },
            status: 'Tersedia',
        });

        return NextResponse.json({ deletedCount: result.deletedCount });
    } catch (error) {
        return reportManagementError('asset clearing', error);
    }
}
export const DELETE = withActivity(DELETEHandler);
