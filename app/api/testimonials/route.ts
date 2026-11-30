import { withActivity } from '@/lib/server/activity';
import { consumeRateLimit } from '@/lib/server/rate-limit';
import { getSessionUser } from '@/lib/server/auth';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    readTestimonialSubmission,
    type LandingTestimonialDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler(request: Request) {
    const user = await getSessionUser();
    if (!user) {
        return NextResponse.json(
            { message: 'Masuk ke akun terlebih dahulu untuk mengirim testimoni.' },
            { status: 401 },
        );
    }

    const contentLength = Number(request.headers.get('content-length') ?? 0);
    if (contentLength > 16_384) {
        return NextResponse.json(
            { message: 'Data testimoni terlalu besar.' },
            { status: 413 },
        );
    }

    let payload: unknown;
    try {
        payload = await request.json();
    } catch {
        return NextResponse.json(
            { message: 'Data testimoni tidak valid.' },
            { status: 400 },
        );
    }
    const { submission, error } = readTestimonialSubmission(payload);
    if (error || !submission) {
        return NextResponse.json(
            { message: error ?? 'Data testimoni tidak valid.' },
            { status: 422 },
        );
    }

    const allowed = await consumeRateLimit(
        'testimonial-submission:user',
        user.id,
        3,
        24 * 60 * 60_000,
    );
    if (!allowed) {
        return NextResponse.json(
            { message: 'Batas pengiriman testimoni harian sudah tercapai.' },
            { status: 429 },
        );
    }

    try {
        const now = new Date();
        const document: LandingTestimonialDocument = {
            _id: new ObjectId(),
            ...submission,
            showOnLanding: false,
            sortOrder: 9999,
            submittedById: new ObjectId(user.id),
            submittedByName: user.name,
            submitterEmail: user.email,
            createdAt: now,
            updatedAt: now,
        };
        await (await getDb())
            .collection<LandingTestimonialDocument>('landing_testimonials')
            .insertOne(document);
        return NextResponse.json(
            { message: 'Testimoni berhasil dikirim untuk ditinjau.' },
            { status: 201 },
        );
    } catch (caughtError) {
        console.error('FAMS testimonial submission failed:', caughtError);
        return NextResponse.json(
            { message: 'Testimoni belum dapat disimpan. Silakan coba lagi.' },
            { status: 500 },
        );
    }
}

export const POST = withActivity(POSTHandler);
