import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import {
    displayBorrowing,
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { getBorrowingCalendarEnds } from '@/lib/server/borrowing-calendar';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function publicCalendarBorrowing(
    borrowing: BorrowingDocument,
    calendarEnd: string,
) {
    const data = displayBorrowing(borrowing);
    return {
        ...data,
        calendarEnd,
        calendarRedacted: true,
        borrower: 'Peminjam lain',
        identity: '',
        borrowerType: '',
        phone: '',
        email: '',
        faculty: '',
        studyProgram: '',
        position: '',
        address: '',
        organization: '',
        borrowingCategory: '',
        purpose: '',
        usageLocation: '',
        participantCount: '',
        submittedAt: '',
        notes: '',
        activityName: '',
        activityPosition: '',
        responsiblePerson: '',
        responsiblePhone: '',
        documents: {},
        assets: data.assets.map((asset) => ({
            id: asset.id,
            code: asset.code,
            name: asset.name,
            type: asset.type,
            image: asset.image,
            location: asset.location,
            condition: asset.condition,
            availableQuantity: asset.availableQuantity,
            summary: asset.summary,
            quantity: asset.quantity,
            images: asset.images,
        })),
    };
}

export async function GET() {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }
        if (!ObjectId.isValid(user.id)) {
            return NextResponse.json(
                { message: 'Identitas akun tidak valid.' },
                { status: 401 },
            );
        }

        const db = await getDb();
        const collection = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(collection);
        const userId = new ObjectId(user.id);
        const borrowings = await collection
            .find({
                approvalStatus: {
                    $in: ['Disetujui', 'Menunggu Persetujuan'],
                },
            })
            .sort({ createdAt: -1 })
            .toArray();
        const calendarEnds = await getBorrowingCalendarEnds(db, borrowings);

        return NextResponse.json({
            borrowings: borrowings.map((borrowing) => {
                const calendarEnd =
                    calendarEnds.get(borrowing._id.toString()) ?? '';
                return user.role === 'peminjam' &&
                    !borrowing.userId.equals(userId)
                    ? publicCalendarBorrowing(borrowing, calendarEnd)
                    : {
                          ...displayBorrowing(borrowing),
                          calendarEnd,
                          isCurrentUser: borrowing.userId.equals(userId),
                      };
            }),
        });
    } catch (error) {
        return reportManagementError('borrowing calendar listing', error);
    }
}
