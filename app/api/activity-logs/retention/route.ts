import {
    readActivityRetention,
    updateActivityRetention,
    withActivity,
    type ActivityRetentionUnit,
} from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { reportManagementError, requireAdmin } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const units: ActivityRetentionUnit[] = ['weeks', 'months', 'years'];

async function GETHandler(_request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        return NextResponse.json({ retention: await readActivityRetention() });
    } catch (error) {
        return reportManagementError('activity retention listing', error);
    }
}

async function PATCHHandler(request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return NextResponse.json(
                { message: 'Pengaturan masa simpan tidak valid.' },
                { status: 400 },
            );
        }
        if (
            typeof payload !== 'object' ||
            payload === null ||
            !('amount' in payload) ||
            !('unit' in payload) ||
            !Number.isSafeInteger(payload.amount) ||
            (payload.amount as number) < 1 ||
            (payload.amount as number) > 9999 ||
            typeof payload.unit !== 'string' ||
            !units.includes(payload.unit as ActivityRetentionUnit)
        ) {
            return NextResponse.json(
                { message: 'Masa simpan harus berupa angka dan satuan yang valid.' },
                { status: 422 },
            );
        }

        const retention = await updateActivityRetention(
            {
                amount: payload.amount as number,
                unit: payload.unit as ActivityRetentionUnit,
            },
            access.user.id,
        );
        return NextResponse.json({ retention });
    } catch (error) {
        return reportManagementError('activity retention update', error);
    }
}

export const GET = withActivity(GETHandler);
export const PATCH = withActivity(PATCHHandler);
