import {
    ensureBorrowingDeadlineNotifications,
    publicMutationDescription,
    type UserNotification,
    withActivity,
} from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { requireClearConfirmation } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: Request) {
    const user = await getSessionUser();
    if (!user) {
        return NextResponse.json(
            { message: 'Sesi tidak valid. Silakan masuk kembali.' },
            { status: 401 },
        );
    }

    const requestedLimit = Number(
        new URL(request.url).searchParams.get('limit') ?? 50,
    );
    const page = Number(new URL(request.url).searchParams.get('page') ?? 1);
    if (
        !Number.isInteger(requestedLimit) ||
        requestedLimit < 1 ||
        !Number.isInteger(page) ||
        page < 1
    ) {
        return NextResponse.json(
            { message: 'Parameter halaman atau jumlah notifikasi tidak valid.' },
            { status: 400 },
        );
    }

    const limit = Math.min(requestedLimit, 100);
    const db = await getDb();
    await ensureBorrowingDeadlineNotifications(db, user);
    const collection = db.collection<UserNotification>('notifications');
    const query = { userId: new ObjectId(user.id) };
    const [notifications, unreadCount, total] = await Promise.all([
        collection
            .find(query)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),
        collection.countDocuments({ ...query, status: 'unread' }),
        collection.countDocuments(query),
    ]);

    return NextResponse.json({
        notifications: notifications.map((notification) => {
            const isAdmin = user.role === 'admin';
            const containsBackendDetails =
                /\b(?:POST|PUT|PATCH|DELETE)\s+\/api\//.test(
                    notification.description,
                );
            return {
                ...notification,
                description:
                    !isAdmin && containsBackendDetails
                        ? publicMutationDescription(
                              notification.title,
                              notification.actorName,
                          )
                        : notification.description,
                method: isAdmin ? notification.method : '',
                path: isAdmin ? notification.path : '',
                id: notification._id?.toString(),
                _id: undefined,
                userId: undefined,
                createdAt: notification.createdAt.toISOString(),
                readAt: notification.readAt?.toISOString() ?? null,
            };
        }),
        unreadCount,
        total,
        page,
        limit,
    });
}

export const GET = withActivity(GETHandler);

async function DELETEHandler(request: Request) {
    const user = await getSessionUser();
    if (!user) {
        return NextResponse.json(
            { message: 'Sesi tidak valid. Silakan masuk kembali.' },
            { status: 401 },
        );
    }

    const confirmation = await requireClearConfirmation(request);
    if (confirmation) return confirmation;

    const result = await (await getDb())
        .collection<UserNotification>('notifications')
        .deleteMany({ userId: new ObjectId(user.id) });

    return NextResponse.json({ deletedCount: result.deletedCount });
}

export const DELETE = withActivity(DELETEHandler);
