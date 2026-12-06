import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { listActiveAcademicCatalog } from '@/lib/server/academic-catalog';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler() {
    try {
        return NextResponse.json(
            await listActiveAcademicCatalog(await getDb()),
        );
    } catch (error) {
        return reportManagementError('academic catalog listing', error);
    }
}

export const GET = withActivity(GETHandler);
