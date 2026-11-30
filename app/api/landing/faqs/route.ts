import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    defaultFAQDisplayLimit,
    displayLandingFAQ,
    type LandingFAQDocument,
} from '@/lib/server/landing-content';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type FAQSettingsDocument = {
    _id: 'faq';
    displayLimit: number;
};

export async function GET() {
    try {
        const db = await getDb();
        const [settings, faqs] = await Promise.all([
            db
                .collection<FAQSettingsDocument>('landing_content_settings')
                .findOne({ _id: 'faq' }),
            db
                .collection<LandingFAQDocument>('landing_faqs')
                .find({ showOnLanding: true })
                .sort({ sortOrder: 1, createdAt: 1 })
                .limit(50)
                .toArray(),
        ]);
        const displayLimit =
            settings !== null &&
            Number.isSafeInteger(settings.displayLimit) &&
            settings.displayLimit >= 1 &&
            settings.displayLimit <= 50
                ? settings.displayLimit
                : defaultFAQDisplayLimit;
        return NextResponse.json({
            faqs: faqs.slice(0, displayLimit).map(displayLandingFAQ),
            displayLimit,
        });
    } catch (error) {
        return reportManagementError('published landing FAQ listing', error);
    }
}
