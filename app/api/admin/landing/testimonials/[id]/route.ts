import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    handleManagementImageError,
    isManagementImageUrl,
    removeOldManagementImage,
    removeReplacedManagementImage,
    reportManagementError,
    requireAdmin,
    storeManagementImage,
} from '@/lib/server/management';
import {
    displayLandingTestimonial,
    readLandingTestimonial,
    type LandingTestimonialDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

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

async function PATCHHandler(request: Request, context: RouteContext) {
    let storedImage: string | null = null;
    let persisted = false;
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await context.params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'Testimoni tidak ditemukan.' },
                { status: 404 },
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
        const collection = (await getDb()).collection<LandingTestimonialDocument>(
            'landing_testimonials',
        );
        const filter = { _id: new ObjectId(id) };
        const existing = await collection.findOne(filter);
        if (!existing) {
            return NextResponse.json(
                { message: 'Testimoni tidak ditemukan.' },
                { status: 404 },
            );
        }
        const includesImage =
            payload instanceof FormData
                ? payload.has('image')
                : typeof payload === 'object' &&
                  payload !== null &&
                  'image' in payload;
        if (!includesImage) testimonial.image = existing.image ?? '';
        if (photo) {
            storedImage = await storeManagementImage(photo, 'testimonials');
            testimonial.image = storedImage;
        }
        const result = await collection.updateOne(filter, {
            $set: { ...testimonial, updatedAt: new Date() },
        });
        if (!result.matchedCount) {
            if (storedImage) await removeOldManagementImage(storedImage);
            return NextResponse.json(
                { message: 'Testimoni tidak ditemukan.' },
                { status: 404 },
            );
        }
        persisted = true;
        if (
            existing.image !== testimonial.image &&
            isManagementImageUrl(existing.image, 'testimonials') &&
            !(await collection.findOne({
                image: existing.image,
                _id: { $ne: filter._id },
            }))
        ) {
            await removeReplacedManagementImage(existing.image);
        }
        const document = await collection.findOne(filter);
        if (!document) {
            return NextResponse.json(
                { message: 'Testimoni tidak ditemukan.' },
                { status: 404 },
            );
        }
        return NextResponse.json({
            testimonial: displayLandingTestimonial(document),
        });
    } catch (error) {
        if (storedImage && !persisted) {
            await removeOldManagementImage(storedImage);
        }
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        return reportManagementError('landing testimonial update', error);
    }
}

async function DELETEHandler(_request: Request, context: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await context.params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'Testimoni tidak ditemukan.' },
                { status: 404 },
            );
        }
        const collection = (await getDb()).collection<LandingTestimonialDocument>(
            'landing_testimonials',
        );
        const filter = { _id: new ObjectId(id) };
        const existing = await collection.findOne(filter);
        if (!existing) {
            return NextResponse.json(
                { message: 'Testimoni tidak ditemukan.' },
                { status: 404 },
            );
        }
        const result = await collection.deleteOne(filter);
        if (!result.deletedCount) {
            return NextResponse.json(
                { message: 'Testimoni tidak ditemukan.' },
                { status: 404 },
            );
        }
        if (
            isManagementImageUrl(existing.image, 'testimonials') &&
            !(await collection.findOne({ image: existing.image }))
        ) {
            await removeReplacedManagementImage(existing.image);
        }
        return NextResponse.json({ message: 'Testimoni dihapus.' });
    } catch (error) {
        return reportManagementError('landing testimonial deletion', error);
    }
}

export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
