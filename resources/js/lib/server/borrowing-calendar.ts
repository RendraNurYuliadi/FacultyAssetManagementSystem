import 'server-only';
import type { Db } from 'mongodb';
import type { BorrowingDocument } from './borrowings';
import type { ReturnDocument } from './returns';

function dateOnly(value?: string) {
    const date = value?.slice(0, 10) ?? '';
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '';
}

function jakartaDate(value: Date | string | undefined) {
    if (!value) return '';
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return value;
    }

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((item) => item.type === type)?.value ?? '';

    return `${part('year')}-${part('month')}-${part('day')}`;
}

export async function getBorrowingCalendarEnds(
    db: Db,
    borrowings: BorrowingDocument[],
) {
    const endsByBorrowing = new Map<string, string>();
    if (borrowings.length === 0) return endsByBorrowing;

    const returns = await db
        .collection<ReturnDocument>('returns')
        .find(
            { borrowingId: { $in: borrowings.map((borrowing) => borrowing._id) } },
            { projection: { borrowingId: 1, assets: 1 } },
        )
        .toArray();

    const returnedAssetDates = new Map<string, string>();
    for (const returnRequest of returns) {
        for (const asset of returnRequest.assets ?? []) {
            if (!asset.id) continue;
            const availableDate = jakartaDate(asset.availableAt);
            if (!availableDate) continue;

            const key = `${returnRequest.borrowingId.toString()}:${asset.id}`;
            const previousDate = returnedAssetDates.get(key);
            if (!previousDate || availableDate > previousDate) {
                returnedAssetDates.set(key, availableDate);
            }
        }
    }

    for (const borrowing of borrowings) {
        const scheduledEnd =
            dateOnly(borrowing.returnDate) ||
            dateOnly(borrowing.endDate) ||
            dateOnly(borrowing.borrowDate);
        const assetEndDates = (borrowing.assets ?? [])
            .map(
                (asset) =>
                    returnedAssetDates.get(
                        `${borrowing._id.toString()}:${asset.id}`,
                    ) || scheduledEnd,
            )
            .filter(Boolean);
        const effectiveEnd = assetEndDates.length
            ? assetEndDates.reduce((latest, date) =>
                  date > latest ? date : latest,
              )
            : scheduledEnd;

        if (effectiveEnd) {
            endsByBorrowing.set(borrowing._id.toString(), effectiveEnd);
        }
    }

    return endsByBorrowing;
}
