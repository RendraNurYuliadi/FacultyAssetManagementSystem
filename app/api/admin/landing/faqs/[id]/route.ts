import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';
import {
    displayLandingFAQ,
    readLandingFAQ,
    type LandingFAQDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await params;
        if (!ObjectId.isValid(id)) return errorResponse('ID FAQ tidak valid.');
        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Data FAQ tidak valid.');
        }
        const { faq, error } = readLandingFAQ(payload);
        if (error || !faq) return errorResponse(error ?? 'Data FAQ tidak valid.');

        const collection = (await getDb()).collection<LandingFAQDocument>(
            'landing_faqs',
        );
        const faqId = new ObjectId(id);
        const updatedAt = new Date();
        const result = await collection.updateOne(
            { _id: faqId },
            { $set: { ...faq, updatedAt } },
        );
        if (!result.matchedCount) return errorResponse('FAQ tidak ditemukan.', 404);
        const saved = await collection.findOne({ _id: faqId });
        return NextResponse.json({
            faq: saved ? displayLandingFAQ(saved) : null,
        });
    } catch (error) {
        return reportManagementError('landing FAQ update', error);
    }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await params;
        if (!ObjectId.isValid(id)) return errorResponse('ID FAQ tidak valid.');
        const result = await (
            await getDb()
        )
            .collection<LandingFAQDocument>('landing_faqs')
            .deleteOne({ _id: new ObjectId(id) });
        if (!result.deletedCount) return errorResponse('FAQ tidak ditemukan.', 404);
        return NextResponse.json({ message: 'FAQ dihapus.' });
    } catch (error) {
        return reportManagementError('landing FAQ deletion', error);
    }
}

export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
