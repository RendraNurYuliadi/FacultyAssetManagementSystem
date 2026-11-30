import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import type { UserNotification } from '@/lib/server/activity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PATCHHandler(_request: Request) {
    const user = await getSessionUser();
    if (!user) {
        return NextResponse.json(
            { message: 'Sesi tidak valid. Silakan masuk kembali.' },
            { status: 401 },
        );
    }

    const result = await (await getDb())
        .collection<UserNotification>('notifications')
        .updateMany(
            {
                userId: new ObjectId(user.id),
                status: 'unread',
            },
            {
                $set: {
                    status: 'read',
                    readAt: new Date(),
                },
            },
        );

    return NextResponse.json({ updated: result.modifiedCount });
}

export const PATCH = withActivity(PATCHHandler);
