import { withActivity } from '@/lib/server/activity';
import { consumeRateLimit } from '@/lib/server/rate-limit';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    readEmailSubscription,
    type EmailSubscriptionDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getClientKey(request: Request) {
    return (
        request.headers
            .get('x-forwarded-for')
            ?.split(',')
            .pop()
            ?.trim() ||
        request.headers.get('x-real-ip')?.trim() ||
        'unknown'
    );
}

async function POSTHandler(request: Request) {
    const contentLength = Number(request.headers.get('content-length') ?? 0);
    if (contentLength > 4096) {
        return NextResponse.json(
            { message: 'Data langganan terlalu besar.' },
            { status: 413 },
        );
    }

    let payload: unknown;
    try {
        payload = await request.json();
    } catch {
        return NextResponse.json(
            { message: 'Data langganan tidak valid.' },
            { status: 400 },
        );
    }
    const { email, error } = readEmailSubscription(payload);
    if (error || !email) {
        return NextResponse.json(
            { message: error ?? 'Alamat email tidak valid.' },
            { status: 422 },
        );
    }

    const [ipAllowed, emailAllowed] = await Promise.all([
        consumeRateLimit(
            'email-subscription:ip',
            getClientKey(request),
            10,
            10 * 60_000,
        ),
        consumeRateLimit('email-subscription:email', email, 3, 10 * 60_000),
    ]);
    if (!ipAllowed || !emailAllowed) {
        return NextResponse.json(
            { message: 'Terlalu banyak percobaan. Silakan coba beberapa menit lagi.' },
            { status: 429 },
        );
    }

    try {
        const now = new Date();
        const subscription: EmailSubscriptionDocument = {
            _id: new ObjectId(),
            email,
            consentAt: now,
            subscribedAt: now,
        };
        await (await getDb())
            .collection<EmailSubscriptionDocument>('landing_subscribers')
            .insertOne(subscription);
        return NextResponse.json(
            { message: 'Email berhasil didaftarkan.' },
            { status: 201 },
        );
    } catch (caughtError) {
        if (
            typeof caughtError === 'object' &&
            caughtError !== null &&
            'code' in caughtError &&
            caughtError.code === 11000
        ) {
            return NextResponse.json({
                message: 'Email ini sudah terdaftar.',
            });
        }
        console.error('FAMS email subscription failed:', caughtError);
        return NextResponse.json(
            { message: 'Email belum dapat didaftarkan. Silakan coba lagi.' },
            { status: 500 },
        );
    }
}

export const POST = withActivity(POSTHandler);
