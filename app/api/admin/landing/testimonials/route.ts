import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    handleManagementImageError,
    removeOldManagementImage,
    reportManagementError,
    requireAdmin,
    storeManagementImage,
} from '@/lib/server/management';
import {
    defaultTestimonialDisplayLimit,
    displayLandingTestimonial,
    readLandingTestimonial,
    type LandingTestimonialDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type TestimonialSettingsDocument = {
    _id: 'testimonial';
    displayLimit: number;
};

function readPhoto(payload: unknown) {
    if (!(payload instanceof FormData)) {
        return { photo: null, error: null };
    }
    const value = payload.get('photo');
    if (value === null) return { photo: null, error: null };
    if (!(value instanceof File)) {
        return { photo: null, error: 'Berkas foto testimoni tidak valid.' };
    }
    return { photo: value.size > 0 ? value : null, error: null };
}

async function GETHandler() {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const db = await getDb();
        const [testimonials, settings] = await Promise.all([
            db
                .collection<LandingTestimonialDocument>('landing_testimonials')
                .find({})
                .sort({ sortOrder: 1, createdAt: 1 })
                .toArray(),
            db
                .collection<TestimonialSettingsDocument>(
                    'landing_content_settings',
                )
                .findOne({ _id: 'testimonial' }),
        ]);
        const displayLimit =
            settings &&
            Number.isSafeInteger(settings.displayLimit) &&
            settings.displayLimit >= 1 &&
            settings.displayLimit <= 10
                ? settings.displayLimit
                : defaultTestimonialDisplayLimit;
        return NextResponse.json({
            testimonials: testimonials.map(displayLandingTestimonial),
            displayLimit,
        });
    } catch (error) {
        return reportManagementError(
            'landing testimonial management listing',
            error,
        );
    }
}

async function POSTHandler(request: Request) {
    let storedImage: string | null = null;
    let persisted = false;
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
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
        const { testimonial, error } = readLandingTestimonial(payload);
        if (error || !testimonial) {
            return NextResponse.json(
                { message: error ?? 'Data testimoni tidak valid.' },
                { status: 422 },
            );
        }
        const { photo, error: photoError } = readPhoto(payload);
        if (photoError) {
            return NextResponse.json({ message: photoError }, { status: 422 });
        }
        if (photo) {
            storedImage = await storeManagementImage(photo, 'testimonials');
            testimonial.image = storedImage;
        }
        const document: LandingTestimonialDocument = {
            _id: new ObjectId(),
            ...testimonial,
            submittedById: null,
            submittedByName: null,
            submitterEmail: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        await (await getDb())
            .collection<LandingTestimonialDocument>('landing_testimonials')
            .insertOne(document);
        persisted = true;
        return NextResponse.json(
            { testimonial: displayLandingTestimonial(document) },
            { status: 201 },
        );
    } catch (error) {
        if (storedImage && !persisted) {
            await removeOldManagementImage(storedImage);
        }
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        return reportManagementError('landing testimonial creation', error);
    }
}

export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
