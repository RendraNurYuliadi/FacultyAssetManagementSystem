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
import {
    displayManagedUser,
    type ManagedUserDocument,
} from '@/lib/server/user-management';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function publicCalendarBorrowing(
    borrowing: BorrowingDocument,
    calendarEnd: string,
    borrowerImage: string,
) {
    const data = displayBorrowing(borrowing);
    return {
        ...data,
        calendarEnd,
        calendarRedacted: true,
        borrowerImage,
        identity: '',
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
        const borrowerIds = Array.from(
            new Set(borrowings.map((borrowing) => borrowing.userId.toString())),
        )
            .filter(ObjectId.isValid)
            .map((id) => new ObjectId(id));
        const borrowerProfiles = borrowerIds.length
            ? await db
                  .collection<ManagedUserDocument>('users')
                  .find(
                      { _id: { $in: borrowerIds } },
                      {
                          projection: {
                              _id: 1,
                              name: 1,
                              email: 1,
                              role: 1,
                              avatar: 1,
                              imageUrls: 1,
                              hasAvatar: 1,
                          },
                      },
                  )
                  .toArray()
            : [];
        const borrowerImages = new Map(
            borrowerProfiles.map((profile) => [
                profile._id.toString(),
                displayManagedUser(profile).avatar,
            ]),
        );
        const calendarEnds = await getBorrowingCalendarEnds(db, borrowings);

        return NextResponse.json({
            borrowings: borrowings.map((borrowing) => {
                const calendarEnd =
                    calendarEnds.get(borrowing._id.toString()) ?? '';
                const borrowerImage =
                    borrowerImages.get(borrowing.userId.toString()) ?? '';
                return user.role === 'peminjam' &&
                    !borrowing.userId.equals(userId)
                    ? publicCalendarBorrowing(
                          borrowing,
                          calendarEnd,
                          borrowerImage,
                      )
                    : {
                          ...displayBorrowing(borrowing),
                          calendarEnd,
                          borrowerImage,
                          isCurrentUser: borrowing.userId.equals(userId),
                      };
            }),
        });
    } catch (error) {
        return reportManagementError('borrowing calendar listing', error);
    }
}
