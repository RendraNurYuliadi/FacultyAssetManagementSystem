import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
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

type RouteContext = { params: Promise<{ id: string }> };

function errorResponse(message: string, status = 400) {
    return NextResponse.json({ message }, { status });
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return errorResponse('ID pesan tidak valid.');
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Perubahan status tidak valid.');
        }
        if (
            typeof payload !== 'object' ||
            payload === null ||
            !('status' in payload) ||
            !isContactSubmissionStatus(payload.status)
        ) {
            return errorResponse('Status pesan tidak valid.', 422);
        }

        const collection = (await getDb()).collection<ContactSubmissionDocument>(
            'contact_submissions',
        );
        const submissionId = new ObjectId(id);
        const updatedAt = new Date();
        const result = await collection.updateOne(
            { _id: submissionId },
            { $set: { status: payload.status, updatedAt } },
        );
        if (!result.matchedCount) {
            return errorResponse('Pesan tidak ditemukan.', 404);
        }
        const submission = await collection.findOne({ _id: submissionId });
        return NextResponse.json({
            submission: submission
                ? displayContactSubmission(submission)
                : null,
        });
    } catch (error) {
        return reportManagementError('contact submission update', error);
    }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;
        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return errorResponse('ID pesan tidak valid.');
        }

        const result = await (
            await getDb()
        )
            .collection<ContactSubmissionDocument>('contact_submissions')
            .deleteOne({ _id: new ObjectId(id) });
        if (!result.deletedCount) {
            return errorResponse('Pesan tidak ditemukan.', 404);
        }
        return NextResponse.json({ message: 'Pesan dihapus.' });
    } catch (error) {
        return reportManagementError('contact submission deletion', error);
    }
}

export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
