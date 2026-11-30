import 'server-only';
import { ObjectId, type Db } from 'mongodb';
import {
    ensureAssetDataModel,
    listAssetDisplays,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingAssetSnapshot,
    type BorrowingDocument,
} from '@/lib/server/borrowings';

const activeApprovalStatuses = [
    'Menunggu Persetujuan',
    'Disetujui',
] as const;

type BorrowingDateRange = {
    start: string;
    startTime: string;
    end: string;
    endTime: string;
};

export type BorrowingAssetAvailability = Omit<
    BorrowingAssetSnapshot,
    'quantity'
> & {
    status: string;
    totalQuantity: number;
    reservedQuantity: number;
};

export async function getBorrowingAssetAvailability(
    db: Db,
    dateRange?: BorrowingDateRange,
    assetIds?: ObjectId[],
): Promise<BorrowingAssetAvailability[]> {
    await ensureAssetDataModel(db);
    const borrowingCollection =
        db.collection<BorrowingDocument>('borrowings');
    await ensureBorrowingApprovalStatuses(borrowingCollection);

    const reservationQuery = dateRange
        ? {
              approvalStatus: { $in: activeApprovalStatuses },
              borrowDate: { $lte: dateRange.end },
              $or: [
                  { returnDate: { $gte: dateRange.start } },
                  { endDate: { $gte: dateRange.start } },
              ],
          }
        : null;

    const [assetDocuments, reservations] = await Promise.all([
        db
            .collection<AssetDocument>('assets')
            .find(assetIds ? { _id: { $in: assetIds } } : {})
            .toArray(),
        reservationQuery
            ? borrowingCollection.find(reservationQuery).toArray()
            : Promise.resolve([] as BorrowingDocument[]),
    ]);

    const rangeStart = dateRange
        ? `${dateRange.start}T${dateRange.startTime}`
        : '';
    const rangeEnd = dateRange
        ? `${dateRange.end}T${dateRange.endTime}`
        : '';
    const overlappingReservations = dateRange
        ? reservations.filter((reservation) => {
              const reservationStart =
                  `${reservation.borrowDate}T${reservation.startTime || '00:00'}`;
              const reservationEndDate =
                  reservation.returnDate &&
                  reservation.returnDate > reservation.endDate
                      ? reservation.returnDate
                      : reservation.endDate;
              const reservationEndTime =
                  reservationEndDate === reservation.endDate
                      ? reservation.endTime || '23:59'
                      : '23:59';
              const reservationEnd =
                  `${reservationEndDate}T${reservationEndTime}`;
              return (
                  reservationStart <= rangeEnd &&
                  reservationEnd >= rangeStart
              );
          })
        : [];

    const reservedQuantity = new Map<string, number>();
    for (const reservation of overlappingReservations) {
        for (const asset of reservation.assets ?? []) {
            reservedQuantity.set(
                asset.id,
                (reservedQuantity.get(asset.id) ?? 0) + asset.quantity,
            );
        }
    }

    const displayedAssets = await listAssetDisplays(db, assetDocuments);

    return displayedAssets.map((asset) => {
        const totalQuantity =
            asset.category === 'Ruangan' ? 1 : asset.quantity;
        const reserved = reservedQuantity.get(asset.id) ?? 0;
        return {
            id: asset.id,
            code: asset.code,
            name: asset.name,
            type: asset.category,
            image: asset.images[0] ?? asset.location?.images[0] ?? '',
            location: asset.location?.name ?? '',
            condition: asset.condition,
            availableQuantity: Math.max(0, totalQuantity - reserved),
            summary: asset.description,
            images: asset.images,
            acquisitionDate: asset.acquisitionDate,
            price: asset.price,
            fundingSource: asset.fundingSource,
            source: asset.source,
            locationDetails: asset.location,
            status: asset.status,
            totalQuantity,
            reservedQuantity: reserved,
        };
    });
}
