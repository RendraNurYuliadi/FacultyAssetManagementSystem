import { withActivity } from '@/lib/server/activity';
import { consumeRateLimit } from '@/lib/server/rate-limit';
import { getSessionUser } from '@/lib/server/auth';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    handleManagementImageError,
    removeOldManagementImage,
    reportManagementError,
    storeManagementImage,
} from '@/lib/server/management';
import {
    publicManagedUserAvatar,
    type ManagedUserDocument,
} from '@/lib/server/user-management';
import {
    readTestimonialSubmission,
    type LandingTestimonialDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const maximumRequestBytes = 5 * 1024 * 1024 + 64 * 1024;
const allowedImageTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
]);

async function POSTHandler(request: Request) {
    const user = await getSessionUser();
    if (!user) {
        return NextResponse.json(
            { message: 'Masuk ke akun terlebih dahulu untuk mengirim testimoni.' },
            { status: 401 },
        );
    }

    const contentLength = Number(request.headers.get('content-length') ?? 0);
    if (contentLength > maximumRequestBytes) {
        return NextResponse.json(
            { message: 'Ukuran foto testimoni maksimal 5 MB.' },
            { status: 413 },
        );
    }

    let payload: unknown;
    try {
        payload = request.headers
            .get('content-type')
            ?.includes('multipart/form-data')
            ? await request.formData()
            : await request.json();
    } catch {
        return NextResponse.json(
            { message: 'Data testimoni tidak valid.' },
            { status: 400 },
        );
    }
    const submissionPayload =
        payload instanceof FormData
            ? {
                  name: payload.get('name'),
                  position: payload.get('position'),
                  institution: payload.get('institution'),
                  quote: payload.get('quote'),
              }
            : payload;
    const { submission, error } =
        readTestimonialSubmission(submissionPayload);
    if (error || !submission) {
        return NextResponse.json(
            { message: error ?? 'Data testimoni tidak valid.' },
            { status: 422 },
        );
    }

    const photoValue =
        payload instanceof FormData ? payload.get('photo') : null;
    if (photoValue !== null && !(photoValue instanceof File)) {
        return NextResponse.json(
            { message: 'Berkas foto testimoni tidak valid.' },
            { status: 422 },
        );
    }
    const photo =
        photoValue instanceof File && photoValue.size > 0
            ? photoValue
            : null;
    if (
        photo &&
        (photo.size > 5 * 1024 * 1024 || !allowedImageTypes.has(photo.type))
    ) {
        return NextResponse.json(
            { message: 'Foto harus JPG, PNG, atau WEBP dan maksimal 5 MB.' },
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

    if (!ObjectId.isValid(user.id)) {
        return NextResponse.json(
            { message: 'Sesi akun tidak valid. Silakan masuk kembali.' },
            { status: 401 },
        );
    }

    let storedImage: string | null = null;
    let persisted = false;
    try {
        const db = await getDb();
        const profile = await db
            .collection<ManagedUserDocument>('users')
            .findOne({ _id: new ObjectId(user.id) });
        if (!profile) {
            return NextResponse.json(
                { message: 'Profil akun tidak ditemukan.' },
                { status: 404 },
            );
        }
        if (photo) {
            storedImage = await storeManagementImage(photo, 'testimonials');
        }
        const now = new Date();
        const document: LandingTestimonialDocument = {
            _id: new ObjectId(),
            ...submission,
            image: storedImage ?? publicManagedUserAvatar(profile),
            showOnLanding: false,
            sortOrder: 9999,
            submittedById: new ObjectId(user.id),
            submittedByName: user.name,
            submitterEmail: user.email,
            createdAt: now,
            updatedAt: now,
        };
        await db
            .collection<LandingTestimonialDocument>('landing_testimonials')
            .insertOne(document);
        persisted = true;
        return NextResponse.json(
            { message: 'Testimoni berhasil dikirim untuk ditinjau.' },
            { status: 201 },
        );
    } catch (caughtError) {
        if (storedImage && !persisted) {
            await removeOldManagementImage(storedImage);
        }
        const imageError = handleManagementImageError(caughtError);
        if (imageError) return imageError;
        return reportManagementError('testimonial submission', caughtError);
    }
}

export const POST = withActivity(POSTHandler);
