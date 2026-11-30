import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    defaultTestimonialDisplayLimit,
    displayPublicLandingTestimonial,
    type LandingTestimonialDocument,
} from '@/lib/server/landing-content';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type TestimonialSettingsDocument = {
    _id: 'testimonial';
    displayLimit: number;
};

export async function GET() {
    try {
        const db = await getDb();
        const [settings, testimonials] = await Promise.all([
            db
                .collection<TestimonialSettingsDocument>(
                    'landing_content_settings',
                )
                .findOne({ _id: 'testimonial' }),
            db
                .collection<LandingTestimonialDocument>('landing_testimonials')
                .find({ showOnLanding: true })
                .sort({ sortOrder: 1, createdAt: 1 })
                .limit(10)
                .toArray(),
        ]);
        const displayLimit =
            settings &&
            Number.isSafeInteger(settings.displayLimit) &&
            settings.displayLimit >= 1 &&
            settings.displayLimit <= 10
                ? settings.displayLimit
                : defaultTestimonialDisplayLimit;
        return NextResponse.json({
            testimonials: testimonials
                .slice(0, displayLimit)
                .map(displayPublicLandingTestimonial),
        });
    } catch (error) {
        return reportManagementError(
            'published landing testimonial listing',
            error,
        );
    }
}
