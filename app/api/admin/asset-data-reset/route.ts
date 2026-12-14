import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    requireAdmin,
    requireClearConfirmation,
    reportManagementError,
} from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const operationalAssetStatuses = [
    'Diproses Peminjam',
    'Dipinjam',
    'Diproses Pengembalian',
    'Diproses Maintenance',
    'Maintenance',
];

async function getResetCounts() {
    const db = await getDb();
    const [
        borrowings,
        returns,
        complaints,
        notifications,
        activityLogs,
        assetsToRelease,
    ] = await Promise.all([
        db.collection('borrowings').countDocuments({}),
        db.collection('returns').countDocuments({}),
        db.collection('complaints').countDocuments({}),
        db.collection('notifications').countDocuments({}),
        db.collection('activity_logs').countDocuments({}),
        db.collection('assets').countDocuments({
            status: { $in: operationalAssetStatuses },
        }),
    ]);

    return {
        borrowings,
        returns,
        complaints,
        notifications,
        activityLogs,
        assetsToRelease,
    };
}

async function GETHandler() {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        return NextResponse.json({ counts: await getResetCounts() });
    } catch (error) {
        return reportManagementError('asset data reset preview', error);
    }
}

async function DELETEHandler(request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const confirmation = await requireClearConfirmation(request);
        if (confirmation) return confirmation;

        const db = await getDb();
        const session = db.client.startSession();
        let deletedCounts;
        try {
            deletedCounts = await session.withTransaction(async () => {
                const borrowings = await db
                    .collection('borrowings')
                    .deleteMany({}, { session });
                const returns = await db
                    .collection('returns')
                    .deleteMany({}, { session });
                const complaints = await db
                    .collection('complaints')
                    .deleteMany({}, { session });
                const notifications = await db
                    .collection('notifications')
                    .deleteMany({}, { session });
                const activityLogs = await db
                    .collection('activity_logs')
                    .deleteMany({}, { session });
                const assets = await db.collection('assets').updateMany(
                    { status: { $in: operationalAssetStatuses } },
                    {
                        $set: {
                            status: 'Tersedia',
                            updatedAt: new Date(),
                        },
                    },
                    { session },
                );

                return {
                    borrowings: borrowings.deletedCount,
                    returns: returns.deletedCount,
                    complaints: complaints.deletedCount,
                    notifications: notifications.deletedCount,
                    activityLogs: activityLogs.deletedCount,
                    assetsReleased: assets.modifiedCount,
                };
            });
        } finally {
            await session.endSession();
        }

        if (!deletedCounts) {
            throw new Error('Reset data aset tidak menghasilkan ringkasan.');
        }

        return NextResponse.json({ deletedCounts });
    } catch (error) {
        return reportManagementError('asset data reset', error);
    }
}

export const GET = GETHandler;
export const DELETE = DELETEHandler;
