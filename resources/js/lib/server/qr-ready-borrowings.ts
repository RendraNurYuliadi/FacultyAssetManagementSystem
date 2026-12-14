import 'server-only';
import { ObjectId, type Db } from 'mongodb';
import {
    ensureAssetDataModel,
    type AssetDocument,
} from './assets';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from './borrowings';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from './returns';

export type QrReadyBorrowing = {
    id: string;
    code: string;
    borrower: string;
    action: 'pickup' | 'return';
    assets: {
        id: string;
        code: string;
        name: string;
        type: 'Barang' | 'Ruangan';
        quantity: number;
    }[];
    borrowDate: string;
    returnDate: string;
};

export async function getQrReadyBorrowings(
    db: Db,
): Promise<QrReadyBorrowing[]> {
    const borrowingCollection =
        db.collection<BorrowingDocument>('borrowings');
    await Promise.all([
        ensureAssetDataModel(db),
        ensureBorrowingApprovalStatuses(borrowingCollection),
        ensureReturnDataModel(db),
    ]);

    const borrowings = await borrowingCollection
        .find({ approvalStatus: 'Disetujui' })
        .sort({ createdAt: -1 })
        .toArray();
    const assetIds = Array.from(
        new Set(
            borrowings.flatMap((borrowing) =>
                (borrowing.assets ?? []).map((asset) => asset.id),
            ),
        ),
    ).filter(ObjectId.isValid);
    const assets = assetIds.length
        ? await db
              .collection<AssetDocument>('assets')
              .find({
                  _id: { $in: assetIds.map((id) => new ObjectId(id)) },
              })
              .toArray()
        : [];
    const assetsById = new Map(
        assets.map((asset) => [asset._id.toString(), asset]),
    );
    const borrowingIds = borrowings
        .filter((borrowing) =>
            (borrowing.assets ?? []).every((asset) =>
                ObjectId.isValid(asset.id),
            ),
        )
        .map((borrowing) => borrowing._id);
    const returns = borrowingIds.length
        ? await db
              .collection<ReturnDocument>('returns')
              .find({ borrowingId: { $in: borrowingIds } })
              .toArray()
        : [];
    const returnsByBorrowingId = new Map<string, ReturnDocument[]>();
    for (const returnRequest of returns) {
        const key = returnRequest.borrowingId.toString();
        const borrowingReturns = returnsByBorrowingId.get(key) ?? [];
        borrowingReturns.push(returnRequest);
        returnsByBorrowingId.set(key, borrowingReturns);
    }

    const readyBorrowings: QrReadyBorrowing[] = [];
    for (const borrowing of borrowings) {
        const borrowingAssets = borrowing.assets ?? [];
        const uniqueAssetIds = Array.from(
            new Set(borrowingAssets.map((asset) => asset.id)),
        );
        if (
            !uniqueAssetIds.length ||
            uniqueAssetIds.some(
                (id) => !ObjectId.isValid(id) || !assetsById.has(id),
            )
        ) {
            continue;
        }

        const currentAssets = uniqueAssetIds
            .map((id) => assetsById.get(id))
            .filter(
                (asset): asset is AssetDocument => asset !== undefined,
            );
        if (currentAssets.length !== uniqueAssetIds.length) continue;
        let action: QrReadyBorrowing['action'];
        let readyAssetIds: string[];
        if (
            currentAssets.every(
                (asset) => asset.status === 'Diproses Peminjam',
            )
        ) {
            action = 'pickup';
            readyAssetIds = uniqueAssetIds;
        } else {
            const returnInProgress = currentAssets.filter(
                (asset) => asset.status === 'Diproses Pengembalian',
            );
            if (
                !returnInProgress.length ||
                currentAssets.some(
                    (asset) => asset.status === 'Diproses Peminjam',
                )
            ) {
                continue;
            }

            const returnRequests =
                returnsByBorrowingId.get(borrowing._id.toString()) ?? [];
            const allReturnsInspected = returnInProgress.every(
                (asset) => {
                    const pendingReturns = returnRequests.flatMap(
                        (returnRequest) =>
                            (returnRequest.assets ?? [])
                                .filter(
                                    (returnAsset) =>
                                        returnAsset.id ===
                                            asset._id.toString() &&
                                        !returnAsset.availableAt &&
                                        !returnAsset.qrProcessedAt,
                                )
                                .map((returnAsset) => ({
                                    returnRequest,
                                    returnAsset,
                                })),
                    );
                    const pendingReturn = pendingReturns[0];
                    const inspectionCondition =
                        pendingReturn?.returnAsset.inspectionCondition;
                    return (
                        pendingReturns.length === 1 &&
                        Boolean(pendingReturn?.returnAsset.inspectedAt) &&
                        (inspectionCondition === 'Baik' ||
                            inspectionCondition === 'Rusak Ringan' ||
                            inspectionCondition === 'Rusak Berat')
                    );
                },
            );
            if (!allReturnsInspected) continue;

            action = 'return';
            readyAssetIds = returnInProgress.map((asset) =>
                asset._id.toString(),
            );
        }

        const readyAssets = readyAssetIds.flatMap((id) => {
            const snapshot = borrowingAssets.find((asset) => asset.id === id);
            const asset = assetsById.get(id);
            if (!asset) return [];
            return [
                {
                    id,
                    code: snapshot?.code || asset.code,
                    name: snapshot?.name || asset.name || asset.code,
                    type: snapshot?.type ?? asset.category,
                    quantity: snapshot?.quantity ?? 1,
                },
            ];
        });
        if (readyAssets.length !== readyAssetIds.length) continue;
        readyBorrowings.push({
            id: borrowing._id.toString(),
            code: borrowing.code,
            borrower: borrowing.borrower,
            action,
            assets: readyAssets,
            borrowDate: borrowing.borrowDate,
            returnDate: borrowing.returnDate,
        });
    }

    return readyBorrowings;
}
