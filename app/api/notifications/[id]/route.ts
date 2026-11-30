import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import type { UserNotification } from '@/lib/server/activity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function PATCHHandler(
    _request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const user = await getSessionUser();
    if (!user) {
        return NextResponse.json(
            { message: 'Sesi tidak valid. Silakan masuk kembali.' },
            { status: 401 },
        );
    }

    const { id } = await params;
    if (!ObjectId.isValid(id)) {
        return NextResponse.json(
            { message: 'Notifikasi tidak ditemukan.' },
            { status: 404 },
        );
    }

    const db = await getDb();
    const result = await db
        .collection<UserNotification>('notifications')
        .updateOne(
            {
                _id: new ObjectId(id),
                userId: new ObjectId(user.id),
            },
            {
                $set: {
                    status: 'read',
                    readAt: new Date(),
                },
            },
        );

    if (!result.matchedCount) {
        return NextResponse.json(
            { message: 'Notifikasi tidak ditemukan.' },
            { status: 404 },
        );
    }
    return NextResponse.json({ updated: true });
}

export const PATCH = withActivity(PATCHHandler);
