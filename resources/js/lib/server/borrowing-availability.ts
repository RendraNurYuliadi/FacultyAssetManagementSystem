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
import type { ReturnDocument } from './returns';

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

function jakartaDateTime(value: Date | string | undefined) {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? '';

    return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}:${part('second')}.${String(
        date.getUTCMilliseconds(),
    ).padStart(3, '0')}`;
}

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
        ? `${dateRange.start}T${dateRange.startTime}:00.000`
        : '';
    const rangeEnd = dateRange
        ? `${dateRange.end}T${dateRange.endTime}:59.999`
        : '';
    const overlappingReservations = dateRange
        ? reservations.filter((reservation) => {
              const reservationStart =
                  `${reservation.borrowDate}T${reservation.startTime || '00:00'}:00.000`;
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
                  `${reservationEndDate}T${reservationEndTime}:59.999`;
              return (
                  reservationStart <= rangeEnd &&
                  reservationEnd >= rangeStart
              );
          })
        : [];

    const returnRequests = overlappingReservations.length
        ? await db
              .collection<ReturnDocument>('returns')
              .find(
                  {
                      borrowingId: {
                          $in: overlappingReservations.map(
                              (reservation) => reservation._id,
                          ),
                      },
                  },
                  { projection: { borrowingId: 1, assets: 1 } },
              )
              .toArray()
        : [];
    const releasedQuantityByReservationAsset = new Map<string, number>();
    for (const returnRequest of returnRequests) {
        for (const returnedAsset of returnRequest.assets ?? []) {
            const availableAt = jakartaDateTime(returnedAsset.availableAt);
            if (
                !returnedAsset.id ||
                !availableAt ||
                availableAt > rangeStart
            ) {
                continue;
            }

            const key = `${returnRequest.borrowingId.toString()}:${returnedAsset.id}`;
            releasedQuantityByReservationAsset.set(
                key,
                (releasedQuantityByReservationAsset.get(key) ?? 0) +
                    Math.max(0, returnedAsset.quantity),
            );
        }
    }

    const reservedQuantity = new Map<string, number>();
    for (const reservation of overlappingReservations) {
        for (const asset of reservation.assets ?? []) {
            const reservationAssetKey =
                `${reservation._id.toString()}:${asset.id}`;
            const reservedAfterReturns = Math.max(
                0,
                asset.quantity -
                    (releasedQuantityByReservationAsset.get(
                        reservationAssetKey,
                    ) ?? 0),
            );
            if (reservedAfterReturns === 0) continue;

            reservedQuantity.set(
                asset.id,
                (reservedQuantity.get(asset.id) ?? 0) +
                    reservedAfterReturns,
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
