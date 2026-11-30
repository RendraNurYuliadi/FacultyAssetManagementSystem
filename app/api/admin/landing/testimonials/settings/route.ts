import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type TestimonialSettingsDocument = {
    _id: 'testimonial';
    displayLimit: number;
    updatedAt: Date;
    updatedBy: string;
};

async function PATCHHandler(request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return NextResponse.json(
                { message: 'Jumlah testimoni tidak valid.' },
                { status: 400 },
            );
        }
        if (
            typeof payload !== 'object' ||
            payload === null ||
            !('displayLimit' in payload) ||
            typeof payload.displayLimit !== 'number' ||
            !Number.isSafeInteger(payload.displayLimit) ||
            payload.displayLimit < 1 ||
            payload.displayLimit > 10
        ) {
            return NextResponse.json(
                { message: 'Jumlah testimoni harus antara 1 dan 10.' },
                { status: 422 },
            );
        }

        const displayLimit = payload.displayLimit;
        await (await getDb())
            .collection<TestimonialSettingsDocument>(
                'landing_content_settings',
            )
            .updateOne(
                { _id: 'testimonial' },
                {
                    $set: {
                        displayLimit,
                        updatedAt: new Date(),
                        updatedBy: access.user.id,
                    },
                },
                { upsert: true },
            );
        return NextResponse.json({ displayLimit });
    } catch (error) {
        return reportManagementError(
            'landing testimonial settings update',
            error,
        );
    }
}

export const PATCH = withActivity(PATCHHandler);
