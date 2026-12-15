import 'server-only';
import { ObjectId, type Db, type Filter } from 'mongodb';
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
import type { ComplaintDocument } from '../../../../app/api/complaints/route';
import type { ReturnDocument } from './returns';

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
    borrowedQuantity: number;
    pendingBorrowingQuantity: number;
    returnPendingQuantity: number;
    maintenanceQuantity: number;
    statusBreakdown: { status: string; quantity: number }[];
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

function currentDateRange(now: Date): BorrowingDateRange {
    const formatted = jakartaDateTime(now);
    const date = formatted.slice(0, 10);
    const time = formatted.slice(11, 16);
    return {
        start: date,
        startTime: time,
        end: date,
        endTime: time,
    };
}

function jakartaDate(value: string, time: string) {
    return new Date(`${value}T${time}:59.999+07:00`);
}

export async function getBorrowingAssetAvailability(
    db: Db,
    dateRange?: BorrowingDateRange,
    assetIds?: ObjectId[],
    excludeBorrowingId?: ObjectId,
): Promise<BorrowingAssetAvailability[]> {
    const effectiveDateRange = dateRange ?? currentDateRange(new Date());
    await ensureAssetDataModel(db);
    const borrowingCollection =
        db.collection<BorrowingDocument>('borrowings');
    await ensureBorrowingApprovalStatuses(borrowingCollection);

    const rangeEndAt = jakartaDate(
        effectiveDateRange.end,
        effectiveDateRange.endTime,
    );
    const assetDocuments = await db
        .collection<AssetDocument>('assets')
        .find(assetIds ? { _id: { $in: assetIds } } : {})
        .toArray();
    const assetStatusById = new Map(
        assetDocuments.map((asset) => [
            asset._id.toString(),
            asset.status,
        ]),
    );
    const legacyCheckedOutAssetIds = assetDocuments
        .filter(
            (asset) =>
                asset.status === 'Dipinjam' ||
                asset.status === 'Diproses Pengembalian',
        )
        .map((asset) => asset._id.toString());
    const reservationConditions: Filter<BorrowingDocument>[] = [
        {
            $and: [
                { borrowDate: { $lte: effectiveDateRange.end } },
                {
                    $or: [
                        {
                            returnDate: {
                                $gte: effectiveDateRange.start,
                            },
                        },
                        {
                            endDate: {
                                $gte: effectiveDateRange.start,
                            },
                        },
                    ],
                },
            ],
        },
        { pickedUpAt: { $lte: rangeEndAt } },
    ];
    if (legacyCheckedOutAssetIds.length) {
        reservationConditions.push({
            approvalStatus: 'Disetujui',
            quantityTrackingVersion: { $exists: false },
            pickedUpAt: { $exists: false },
            assets: {
                $elemMatch: {
                    id: { $in: legacyCheckedOutAssetIds },
                },
            },
        });
    }
    const reservationQuery: Filter<BorrowingDocument> = {
        approvalStatus: 'Disetujui',
        ...(excludeBorrowingId
            ? { _id: { $ne: excludeBorrowingId } }
            : {}),
        $or: reservationConditions,
    };
    const reservations =
        await borrowingCollection.find(reservationQuery).toArray();

    const rangeStart =
        `${effectiveDateRange.start}T${effectiveDateRange.startTime}:00.000`;
    const rangeEnd =
        `${effectiveDateRange.end}T${effectiveDateRange.endTime}:59.999`;
    const overlappingReservations = reservations.filter((reservation) => {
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
        const overlapsSchedule =
            reservationStart <= rangeEnd && reservationEnd >= rangeStart;
        const wasPickedUp =
            reservation.pickedUpAt &&
            jakartaDateTime(reservation.pickedUpAt) <= rangeEnd;
        const isLegacyCheckedOut =
            reservation.approvalStatus === 'Disetujui' &&
            !reservation.quantityTrackingVersion &&
            !reservation.pickedUpAt &&
            (reservation.assets ?? []).some((asset) => {
                const status = assetStatusById.get(asset.id);
                return (
                    status === 'Dipinjam' ||
                    status === 'Diproses Pengembalian'
                );
            });
        return (
            overlapsSchedule ||
            Boolean(wasPickedUp) ||
            isLegacyCheckedOut
        );
    });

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
    const returnPendingQuantityByReservationAsset = new Map<string, number>();
    for (const returnRequest of returnRequests) {
        for (const returnedAsset of returnRequest.assets ?? []) {
            const key =
                `${returnRequest.borrowingId.toString()}:${returnedAsset.id}`;
            if (
                returnedAsset.id &&
                !returnedAsset.qrProcessedAt &&
                !returnedAsset.availableAt
            ) {
                returnPendingQuantityByReservationAsset.set(
                    key,
                    (returnPendingQuantityByReservationAsset.get(key) ?? 0) +
                        Math.max(0, returnedAsset.quantity),
                );
            }
            const releasedAt = jakartaDateTime(
                returnedAsset.availableAt ?? returnedAsset.qrProcessedAt,
            );
            if (
                !returnedAsset.id ||
                !releasedAt ||
                releasedAt > rangeStart
            ) {
                continue;
            }

            releasedQuantityByReservationAsset.set(
                key,
                (releasedQuantityByReservationAsset.get(key) ?? 0) +
                Math.max(0, returnedAsset.quantity),
            );
        }
    }

    const reservedQuantity = new Map<string, number>();
    const borrowedQuantity = new Map<string, number>();
    const pendingBorrowingQuantity = new Map<string, number>();
    const returnPendingQuantity = new Map<string, number>();
    for (const reservation of overlappingReservations) {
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
        const isScheduled =
            reservationStart <= rangeEnd && reservationEnd >= rangeStart;
        const isCheckedOut =
            reservation.pickedUpAt &&
            jakartaDateTime(reservation.pickedUpAt) <= rangeEnd;

        for (const asset of reservation.assets ?? []) {
            const status = assetStatusById.get(asset.id);
            const isLegacyCheckedOut =
                reservation.approvalStatus === 'Disetujui' &&
                !reservation.quantityTrackingVersion &&
                !reservation.pickedUpAt &&
                (status === 'Dipinjam' ||
                    status === 'Diproses Pengembalian');
            if (
                !isScheduled &&
                !isCheckedOut &&
                !isLegacyCheckedOut
            ) {
                continue;
            }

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
            const pendingReturn = Math.min(
                reservedAfterReturns,
                returnPendingQuantityByReservationAsset.get(
                    reservationAssetKey,
                ) ?? 0,
            );
            if (pendingReturn > 0) {
                returnPendingQuantity.set(
                    asset.id,
                    (returnPendingQuantity.get(asset.id) ?? 0) +
                        pendingReturn,
                );
            }

            const remainingBorrowed =
                reservedAfterReturns - pendingReturn;
            const isLegacyReturnProcessing =
                isLegacyCheckedOut &&
                status === 'Diproses Pengembalian' &&
                pendingReturn === 0;
            if (remainingBorrowed <= 0) continue;
            if (isLegacyReturnProcessing) {
                returnPendingQuantity.set(
                    asset.id,
                    (returnPendingQuantity.get(asset.id) ?? 0) +
                        remainingBorrowed,
                );
            } else if (isCheckedOut || isLegacyCheckedOut) {
                borrowedQuantity.set(
                    asset.id,
                    (borrowedQuantity.get(asset.id) ?? 0) +
                        remainingBorrowed,
                );
            } else if (isScheduled) {
                pendingBorrowingQuantity.set(
                    asset.id,
                    (pendingBorrowingQuantity.get(asset.id) ?? 0) +
                        remainingBorrowed,
                );
            }
        }
    }

    const assetIdsAsStrings = assetDocuments.map((asset) =>
        asset._id.toString(),
    );
    const complaints = assetIdsAsStrings.length
        ? await db
              .collection<ComplaintDocument>('complaints')
              .find(
                  {
                      assetId: { $in: assetIdsAsStrings },
                      status: { $in: ['Menunggu', 'Diproses'] },
                  },
                  {
                      projection: {
                          assetId: 1,
                          sourceReturnAssetKey: 1,
                          status: 1,
                          quantity: 1,
                      },
                  },
              )
              .toArray()
        : [];
    const returnIds = Array.from(
        new Set(
            complaints.flatMap((complaint) => {
                const returnId =
                    complaint.sourceReturnAssetKey?.split(':')[0] ?? '';
                return ObjectId.isValid(returnId) ? [returnId] : [];
            }),
        ),
    ).map((id) => new ObjectId(id));
    const maintenanceReturns = returnIds.length
        ? await db
              .collection<ReturnDocument>('returns')
              .find(
                  { _id: { $in: returnIds } },
                  { projection: { assets: 1 } },
              )
              .toArray()
        : [];
    const returnedQuantityByAsset = new Map<string, number>();
    for (const returnRequest of maintenanceReturns) {
        for (const returnedAsset of returnRequest.assets ?? []) {
            const key =
                `${returnRequest._id.toString()}:${returnedAsset.id}`;
            returnedQuantityByAsset.set(
                key,
                Math.max(0, returnedAsset.quantity),
            );
        }
    }

    const maintenanceQuantity = new Map<string, number>();
    const maintenanceAllUnits = new Set<string>();
    const pendingMaintenanceAssetIds = new Set(
        complaints
            .filter((complaint) => complaint.status === 'Menunggu')
            .map((complaint) => complaint.assetId),
    );
    for (const complaint of complaints) {
        if (complaint.status !== 'Diproses') continue;
        const sourceKey = complaint.sourceReturnAssetKey;
        const sourceQuantity = sourceKey
            ? returnedQuantityByAsset.get(sourceKey)
            : complaint.quantity;
        const affectedQuantity = sourceQuantity ?? complaint.quantity;
        if (
            typeof affectedQuantity !== 'number' ||
            !Number.isInteger(affectedQuantity) ||
            affectedQuantity < 1
        ) {
            maintenanceAllUnits.add(complaint.assetId);
            continue;
        }
        maintenanceQuantity.set(
            complaint.assetId,
            (maintenanceQuantity.get(complaint.assetId) ?? 0) +
                affectedQuantity,
        );
    }

    const displayedAssets = await listAssetDisplays(db, assetDocuments);

    return displayedAssets.map((asset) => {
        const totalQuantity =
            asset.category === 'Ruangan' ? 1 : asset.quantity;
        const reserved = reservedQuantity.get(asset.id) ?? 0;
        const borrowed = borrowedQuantity.get(asset.id) ?? 0;
        const pendingBorrowing =
            pendingBorrowingQuantity.get(asset.id) ?? 0;
        const returnPending = returnPendingQuantity.get(asset.id) ?? 0;
        const classifiedReserved = borrowed + pendingBorrowing + returnPending;
        const unclassifiedReserved = Math.max(
            0,
            reserved - classifiedReserved,
        );
        if (unclassifiedReserved > 0) {
            if (asset.status === 'Diproses Pengembalian') {
                returnPendingQuantity.set(
                    asset.id,
                    returnPending + unclassifiedReserved,
                );
            } else if (asset.status === 'Dipinjam') {
                borrowedQuantity.set(
                    asset.id,
                    borrowed + unclassifiedReserved,
                );
            } else {
                pendingBorrowingQuantity.set(
                    asset.id,
                    pendingBorrowing + unclassifiedReserved,
                );
            }
        }
        const hasMaintenanceComplaint = maintenanceQuantity.has(asset.id);
        const statusBlocksAllUnits =
            maintenanceAllUnits.has(asset.id) ||
            (!hasMaintenanceComplaint &&
                !pendingMaintenanceAssetIds.has(asset.id) &&
                (asset.status === 'Diproses Maintenance' ||
                    asset.status === 'Maintenance'));
        const maintenanceCapacity = Math.max(0, totalQuantity - reserved);
        const maintenance = Math.min(
            maintenanceCapacity,
            statusBlocksAllUnits
                ? maintenanceCapacity
                : maintenanceQuantity.get(asset.id) ?? 0,
        );
        const available =
            asset.status === 'Tidak Aktif'
                ? 0
                : Math.max(0, totalQuantity - reserved - maintenance);
        const statusBreakdown: { status: string; quantity: number }[] = [];
        if (asset.status === 'Tidak Aktif') {
            statusBreakdown.push({
                status: 'Tidak Aktif',
                quantity: totalQuantity,
            });
        } else {
            if (available > 0) {
                statusBreakdown.push({
                    status: 'Tersedia',
                    quantity: available,
                });
            }
            const pendingBorrowingCount =
                pendingBorrowingQuantity.get(asset.id) ?? 0;
            if (pendingBorrowingCount > 0) {
                statusBreakdown.push({
                    status: 'Diproses Peminjam',
                    quantity: pendingBorrowingCount,
                });
            }
            const borrowedCount = borrowedQuantity.get(asset.id) ?? 0;
            if (borrowedCount > 0) {
                statusBreakdown.push({
                    status: 'Dipinjam',
                    quantity: borrowedCount,
                });
            }
            const returnPendingCount =
                returnPendingQuantity.get(asset.id) ?? 0;
            if (returnPendingCount > 0) {
                statusBreakdown.push({
                    status: 'Diproses Pengembalian',
                    quantity: returnPendingCount,
                });
            }
            if (maintenance > 0) {
                statusBreakdown.push({
                    status:
                        asset.status === 'Diproses Maintenance'
                            ? 'Diproses Maintenance'
                            : 'Maintenance',
                    quantity: maintenance,
                });
            }
        }
        return {
            id: asset.id,
            code: asset.code,
            name: asset.name,
            type: asset.category,
            image: asset.images[0] ?? asset.location?.images[0] ?? '',
            location: asset.location?.name ?? '',
            condition: asset.condition,
            availableQuantity: available,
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
            borrowedQuantity: borrowedQuantity.get(asset.id) ?? 0,
            pendingBorrowingQuantity:
                pendingBorrowingQuantity.get(asset.id) ?? 0,
            returnPendingQuantity:
                returnPendingQuantity.get(asset.id) ?? 0,
            maintenanceQuantity: maintenance,
            statusBreakdown,
        };
    });
}
