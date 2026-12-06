import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';
import { seedDefaultAcademicCatalog } from '@/lib/server/academic-catalog';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler() {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const seeded = await seedDefaultAcademicCatalog(await getDb());
        return NextResponse.json({ seeded });
    } catch (error) {
        return reportManagementError('default academic catalog seeding', error);
    }
}

export const POST = withActivity(POSTHandler);
