import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';
import {
    displayLandingTestimonial,
    readLandingTestimonial,
    type LandingTestimonialDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

async function PATCHHandler(request: Request, context: RouteContext) {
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
            payload = await request.json();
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
        const collection = (await getDb()).collection<LandingTestimonialDocument>(
            'landing_testimonials',
        );
        const filter = { _id: new ObjectId(id) };
        const result = await collection.updateOne(filter, {
            $set: { ...testimonial, updatedAt: new Date() },
        });
        if (!result.matchedCount) {
            return NextResponse.json(
                { message: 'Testimoni tidak ditemukan.' },
                { status: 404 },
            );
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
        const result = await (await getDb())
            .collection<LandingTestimonialDocument>('landing_testimonials')
            .deleteOne({ _id: new ObjectId(id) });
        if (!result.deletedCount) {
            return NextResponse.json(
                { message: 'Testimoni tidak ditemukan.' },
                { status: 404 },
            );
        }
        return NextResponse.json({ message: 'Testimoni dihapus.' });
    } catch (error) {
        return reportManagementError('landing testimonial deletion', error);
    }
}

export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
