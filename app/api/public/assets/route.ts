import { NextResponse } from 'next/server';
import { withActivity } from '@/lib/server/activity';
import { getDb } from '@/lib/server/db';
import {
    ensureAssetDataModel,
    listAssetDisplays,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { reportManagementError } from '@/lib/server/management';
import { getQrProcessedReturnAssetKeys } from '@/lib/server/returns';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler() {
    try {
        const db = await getDb();
        await ensureAssetDataModel(db);
        const assetDocuments = await db
            .collection<AssetDocument>('assets')
            .find({})
            .sort({ createdAt: -1 })
            .toArray();
        const borrowings = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        const [totalBorrowings, pendingApprovals, pendingDamageReports] =
            await Promise.all([
                borrowings.countDocuments(),
                borrowings.countDocuments({
                    approvalStatus: 'Menunggu Persetujuan',
                }),
                db
                    .collection<{ status: string }>('complaints')
                    .countDocuments({ status: 'Menunggu' }),
            ]);
        const assetsWithBorrowingProgress = assetDocuments.filter((asset) =>
            [
                'Diproses Peminjam',
                'Dipinjam',
                'Diproses Pengembalian',
            ].includes(asset.status),
        );
        const borrowingsByAssetId = new Map<string, BorrowingDocument[]>();

        if (assetsWithBorrowingProgress.length > 0) {
            const assetIds = assetsWithBorrowingProgress.map((asset) =>
                asset._id.toString(),
            );
            const activeBorrowings = await borrowings
                .find(
                    {
                        approvalStatus: {
                            $in: ['Menunggu Persetujuan', 'Disetujui'],
                        },
                        'assets.id': { $in: assetIds },
                    },
                    {
                        projection: {
                            code: 1,
                            approvalStatus: 1,
                            submittedAt: 1,
                            borrowDate: 1,
                            startTime: 1,
                            returnDate: 1,
                            endTime: 1,
                            assets: 1,
                        },
                    },
                )
                .sort({ createdAt: -1 })
                .toArray();
            const qrProcessedReturnAssetKeys =
                await getQrProcessedReturnAssetKeys(
                    db,
                    activeBorrowings.map((borrowing) => borrowing._id),
                );
            const assetsById = new Map(
                assetsWithBorrowingProgress.map((asset) => [
                    asset._id.toString(),
                    asset,
                ]),
            );

            for (const borrowing of activeBorrowings) {
                for (const borrowingAsset of borrowing.assets ?? []) {
                    const asset = assetsById.get(borrowingAsset.id);
                    if (!asset) continue;

                    if (
                        qrProcessedReturnAssetKeys.has(
                            `${borrowing._id.toString()}:${borrowingAsset.id}`,
                        )
                    ) {
                        continue;
                    }

                    const expectedApprovalStatus =
                        asset.status === 'Diproses Peminjam'
                            ? 'Menunggu Persetujuan'
                            : 'Disetujui';
                    if (borrowing.approvalStatus !== expectedApprovalStatus) {
                        continue;
                    }

                    const key = asset._id.toString();
                    const assetBorrowings =
                        borrowingsByAssetId.get(key) ?? [];
                    if (
                        !assetBorrowings.some((item) =>
                            item._id.equals(borrowing._id),
                        )
                    ) {
                        assetBorrowings.push(borrowing);
                        borrowingsByAssetId.set(key, assetBorrowings);
                    }
                }
            }
        }
        const displays = await listAssetDisplays(db, assetDocuments);

        return NextResponse.json({
            summary: {
                totalBorrowings,
                pendingApprovals,
                pendingDamageReports,
            },
            assets: displays.map((asset) => ({
                id: asset.id,
                code: asset.code,
                name: asset.name,
                category: asset.category,
                quantity: asset.quantity,
                condition: asset.condition,
                status: asset.status,
                createdAt: asset.createdAt,
                acquisitionDate: asset.acquisitionDate,
                price: asset.price,
                fundingSource: asset.fundingSource,
                description: asset.description,
                images: asset.images,
                source: asset.source,
                location: asset.location,
                borrowingProgress: (
                    borrowingsByAssetId.get(asset.id) ?? []
                ).map((borrowing) => {
                    const borrowedAsset = borrowing.assets?.find(
                        (item) => item.id === asset.id,
                    );
                    if (!borrowedAsset) {
                        throw new Error(
                            'Jumlah aset pada tiket peminjaman tidak tersedia.',
                        );
                    }

                    return {
                        code: '',
                        quantity: borrowedAsset.quantity,
                        approvalStatus:
                            borrowing.approvalStatus ??
                            'Menunggu Persetujuan',
                        borrower: 'Peminjam terdaftar',
                        borrowerPhoto: '',
                        borrowerType: '',
                        identity: '',
                        submittedAt: borrowing.submittedAt,
                        borrowDate: borrowing.borrowDate,
                        startTime: borrowing.startTime,
                        returnDate: borrowing.returnDate,
                        endTime: borrowing.endTime,
                    };
                }),
            })),
        });
    } catch (error) {
        return reportManagementError('public asset catalog', error);
    }
}

export const GET = withActivity(GETHandler);
