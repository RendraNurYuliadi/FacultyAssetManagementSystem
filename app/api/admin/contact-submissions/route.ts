import { withActivity } from '@/lib/server/activity';
import { ObjectId, type Filter } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';
import {
    displayContactSubmission,
    isContactSubmissionStatus,
    type ContactSubmissionDocument,
} from '@/lib/server/landing-content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const searchParams = new URL(request.url).searchParams;
        const page = Number(searchParams.get('page') ?? 1);
        const requestedStatus = searchParams.get('status') ?? 'Semua';
        if (!Number.isSafeInteger(page) || page < 1) {
            return NextResponse.json(
                { message: 'Nomor halaman tidak valid.' },
                { status: 400 },
            );
        }
        if (
            requestedStatus !== 'Semua' &&
            !isContactSubmissionStatus(requestedStatus)
        ) {
            return NextResponse.json(
                { message: 'Status pesan tidak valid.' },
                { status: 400 },
            );
        }

        const query: Filter<ContactSubmissionDocument> =
            requestedStatus === 'Semua'
                ? {}
                : { status: requestedStatus };
        const collection = (await getDb()).collection<ContactSubmissionDocument>(
            'contact_submissions',
        );
        const pageSize = 20;
        const [
            items,
            total,
            newCount,
            readCount,
            followUpCount,
        ] = await Promise.all([
            collection
                .find(query)
                .sort({ createdAt: -1 })
                .skip((page - 1) * pageSize)
                .limit(pageSize)
                .toArray(),
            collection.countDocuments(query),
            collection.countDocuments({ status: 'Baru' }),
            collection.countDocuments({ status: 'Dibaca' }),
            collection.countDocuments({ status: 'Ditindaklanjuti' }),
        ]);
        return NextResponse.json({
            submissions: items.map(displayContactSubmission),
            total,
            newCount,
            readCount,
            followUpCount,
            page,
            pageSize,
        });
    } catch (error) {
        return reportManagementError('contact submissions listing', error);
    }
}

export const GET = withActivity(GETHandler);
