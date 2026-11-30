import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';
import type { EmailSubscriptionDocument } from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

async function DELETEHandler(_request: Request, context: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await context.params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'Alamat email tidak ditemukan.' },
                { status: 404 },
            );
        }
        const result = await (await getDb())
            .collection<EmailSubscriptionDocument>('landing_subscribers')
            .deleteOne({ _id: new ObjectId(id) });
        if (!result.deletedCount) {
            return NextResponse.json(
                { message: 'Alamat email tidak ditemukan.' },
                { status: 404 },
            );
        }
        return NextResponse.json({ message: 'Alamat email dihapus.' });
    } catch (error) {
        return reportManagementError('email subscriber deletion', error);
    }
}

export const DELETE = withActivity(DELETEHandler);
