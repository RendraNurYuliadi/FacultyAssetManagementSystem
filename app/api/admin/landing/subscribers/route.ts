import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';
import {
    displayEmailSubscription,
    type EmailSubscriptionDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler() {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const collection = (await getDb()).collection<EmailSubscriptionDocument>(
            'landing_subscribers',
        );
        const [subscribers, total] = await Promise.all([
            collection
                .find({})
                .sort({ subscribedAt: -1 })
                .limit(500)
                .toArray(),
            collection.countDocuments(),
        ]);
        return NextResponse.json({
            subscribers: subscribers.map(displayEmailSubscription),
            total,
        });
    } catch (error) {
        return reportManagementError('email subscriber listing', error);
    }
}

export const GET = withActivity(GETHandler);
