import { NextResponse, type NextRequest } from 'next/server';
import { ObjectId } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { isManagementImageUrl } from '@/lib/server/image-url';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

async function GETHandler(
    request: NextRequest,
    { params }: RouteContext,
) {
    const user = await getSessionUser();
    if (!user) return new NextResponse(null, { status: 401 });

    const { id } = await params;
    if (!ObjectId.isValid(id)) return new NextResponse(null, { status: 404 });

    const record = await (await getDb())
        .collection<{ avatar?: string }>('users')
        .findOne(
            { _id: new ObjectId(id) },
            { projection: { avatar: 1 } },
        );
    const avatar = record?.avatar;
    if (avatar && isManagementImageUrl(avatar, 'users')) {
        return NextResponse.redirect(new URL(avatar, request.url));
    }

    const match = avatar?.match(
        /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/,
    );
    if (!match) return new NextResponse(null, { status: 404 });

    return new NextResponse(Buffer.from(match[2], 'base64'), {
        headers: {
            'Content-Type': match[1],
            'Cache-Control': 'private, max-age=3600',
            'X-Content-Type-Options': 'nosniff',
        },
    });
}

export const GET = GETHandler;
