import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';
import {
    defaultFAQDisplayLimit,
    displayLandingFAQ,
    readLandingFAQ,
    type LandingFAQDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type FAQSettingsDocument = {
    _id: 'faq';
    displayLimit: number;
};

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

async function GETHandler() {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const db = await getDb();
        const [faqs, settings] = await Promise.all([
            db
                .collection<LandingFAQDocument>('landing_faqs')
                .find({})
                .sort({ sortOrder: 1, createdAt: 1 })
                .toArray(),
            db
                .collection<FAQSettingsDocument>('landing_content_settings')
                .findOne({ _id: 'faq' }),
        ]);
        const displayLimit =
            settings !== null &&
            Number.isSafeInteger(settings.displayLimit) &&
            settings.displayLimit >= 1 &&
            settings.displayLimit <= 50
                ? settings.displayLimit
                : defaultFAQDisplayLimit;
        return NextResponse.json({
            faqs: faqs.map(displayLandingFAQ),
            displayLimit,
        });
    } catch (error) {
        return reportManagementError('landing FAQ management listing', error);
    }
}

async function POSTHandler(request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Data FAQ tidak valid.');
        }
        const { faq, error } = readLandingFAQ(payload);
        if (error || !faq) return errorResponse(error ?? 'Data FAQ tidak valid.');

        const document: LandingFAQDocument = {
            _id: new ObjectId(),
            ...faq,
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        await (await getDb())
            .collection<LandingFAQDocument>('landing_faqs')
            .insertOne(document);
        return NextResponse.json(
            { faq: displayLandingFAQ(document) },
            { status: 201 },
        );
    } catch (error) {
        return reportManagementError('landing FAQ creation', error);
    }
}

export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
