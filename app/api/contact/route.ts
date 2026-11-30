import { withActivity, type UserNotification } from '@/lib/server/activity';
import { consumeRateLimit } from '@/lib/server/rate-limit';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import { contactCategories } from '@/types/landing-content';
import type { ContactSubmissionDocument } from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function errorResponse(message: string, status = 400) {
    return NextResponse.json({ message }, { status });
}

async function POSTHandler(request: Request) {
    const contentLength = Number(request.headers.get('content-length') ?? 0);
    if (contentLength > 16_384) {
        return errorResponse('Pesan terlalu besar untuk dikirim.', 413);
    }

    let payload: unknown;
    try {
        payload = await request.json();
    } catch {
        return errorResponse('Data formulir tidak valid.');
    }
    if (typeof payload !== 'object' || payload === null) {
        return errorResponse('Data formulir tidak valid.');
    }

    const input = payload as Record<string, unknown>;
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email =
        typeof input.email === 'string'
            ? input.email.trim().toLowerCase()
            : '';
    const category =
        typeof input.category === 'string' ? input.category.trim() : '';
    const subject =
        typeof input.subject === 'string' ? input.subject.trim() : '';
    const message =
        typeof input.message === 'string' ? input.message.trim() : '';

    if (name.length < 3 || name.length > 100) {
        return errorResponse('Nama harus berisi 3–100 karakter.', 422);
    }
    if (email.length > 150 || !emailPattern.test(email)) {
        return errorResponse('Alamat email tidak valid.', 422);
    }
    if (!contactCategories.some((value) => value === category)) {
        return errorResponse('Kategori pertanyaan tidak valid.', 422);
    }
    if (subject.length < 3 || subject.length > 150) {
        return errorResponse('Subjek harus berisi 3–150 karakter.', 422);
    }
    if (message.length < 10 || message.length > 1000) {
        return errorResponse('Pesan harus berisi 10–1.000 karakter.', 422);
    }

    const forwardedFor = request.headers
        .get('x-forwarded-for')
        ?.split(',')
        .pop()
        ?.trim();
    const clientKey =
        forwardedFor ||
        request.headers.get('x-real-ip')?.trim() ||
        'unknown';
    const [ipAllowed, emailAllowed] = await Promise.all([
        consumeRateLimit('contact-submission:ip', clientKey, 5, 10 * 60_000),
        consumeRateLimit(
            'contact-submission:email',
            email,
            3,
            10 * 60_000,
        ),
    ]);
    if (!ipAllowed || !emailAllowed) {
        return errorResponse(
            'Terlalu banyak pesan dikirim. Silakan coba beberapa menit lagi.',
            429,
        );
    }

    try {
        const db = await getDb();
        const now = new Date();
        const submission: ContactSubmissionDocument = {
            _id: new ObjectId(),
            name,
            email,
            category,
            subject,
            message,
            status: 'Baru' as const,
            createdAt: now,
            updatedAt: now,
        };
        const result = await db
            .collection<ContactSubmissionDocument>('contact_submissions')
            .insertOne(submission);

        try {
            const administrators = await db
                .collection<{ _id: ObjectId }>('users')
                .find({ role: 'admin' }, { projection: { _id: 1 } })
                .toArray();
            if (administrators.length) {
                await db
                    .collection<UserNotification>('notifications')
                    .insertMany(
                        administrators.map((administrator) => ({
                            userId: administrator._id,
                            title: 'Pesan kontak baru',
                            description: `${name} mengirim pertanyaan tentang ${category}.`,
                            severity: 'info',
                            href: '/dashboard/pengaturan/pesan-kontak',
                            actorName: name,
                            method: 'POST',
                            path: '/api/contact',
                            status: 'unread',
                            createdAt: now,
                            readAt: null,
                        })),
                    );
            }
        } catch (error) {
            console.error(
                'FAMS could not notify administrators about a contact submission:',
                error,
            );
        }

        return NextResponse.json(
            { id: result.insertedId.toString(), message: 'Pesan terkirim.' },
            { status: 201 },
        );
    } catch (error) {
        console.error('FAMS contact submission failed:', error);
        return NextResponse.json(
            { message: 'Pesan belum dapat disimpan. Silakan coba lagi.' },
            { status: 500 },
        );
    }
}

export const POST = withActivity(POSTHandler);
