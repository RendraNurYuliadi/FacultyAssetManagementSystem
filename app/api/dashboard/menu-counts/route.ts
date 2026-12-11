import { withActivity } from '@/lib/server/activity';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from '@/lib/server/returns';
import { reportManagementError } from '@/lib/server/management';
import type { ContactSubmissionDocument } from '@/lib/server/landing-content';
import { getQrReadyBorrowings } from '@/lib/server/qr-ready-borrowings';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ComplaintCountDocument = {
    userId: ObjectId;
    status: 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
};

async function GETHandler() {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }
        if (
            !ObjectId.isValid(user.id) ||
            !['admin', 'pengelola', 'peminjam'].includes(user.role)
        ) {
            return NextResponse.json(
                { message: 'Akun tidak memiliki akses ke pengingat menu.' },
                { status: 403 },
            );
        }

        const db = await getDb();
        const userId = new ObjectId(user.id);
        const borrowings =
            db.collection<BorrowingDocument>('borrowings');
        const returns = db.collection<ReturnDocument>('returns');
        const complaints =
            db.collection<ComplaintCountDocument>('complaints');
        await Promise.all([
            ensureBorrowingApprovalStatuses(borrowings),
            ensureReturnDataModel(db),
        ]);

        const unreadNotifications = db
            .collection<{ userId: ObjectId; status: string }>('notifications')
            .countDocuments({ userId, status: 'unread' });
        const [assets, items, rooms, locations, users, organizations] =
            await Promise.all([
                db.collection('assets').countDocuments(),
                db.collection('items').countDocuments(),
                db.collection('rooms').countDocuments(),
                db.collection('locations').countDocuments(),
                db.collection('users').countDocuments(),
                db.collection('organizations').countDocuments(),
            ]);
        const [borrowingsTotal, returnsTotal, complaintsTotal] =
            await Promise.all([
                borrowings.countDocuments(),
                returns.countDocuments(),
                complaints.countDocuments(),
            ]);
        const summary = {
            assets,
            items,
            rooms,
            locations,
            users,
            organizations,
            borrowings: borrowingsTotal,
            returns: returnsTotal,
            complaints: complaintsTotal,
            unreadNotifications: await unreadNotifications,
        };
        const counts: Record<string, number> = {
            '/dashboard/notifikasi': summary.unreadNotifications,
        };

        if (user.role === 'admin' || user.role === 'pengelola') {
            const [
                pendingBorrowings,
                pendingComplaints,
                maintenanceCases,
                returnsWaitingForInspection,
                qrReadyBorrowings,
                newContactSubmissions,
            ] = await Promise.all([
                borrowings.countDocuments({
                    approvalStatus: 'Menunggu Persetujuan',
                }),
                complaints.countDocuments({ status: 'Menunggu' }),
                complaints.countDocuments({ status: 'Diproses' }),
                returns.countDocuments({
                    assets: {
                        $elemMatch: {
                            inspectedAt: { $in: [null, ''] },
                        },
                    },
                }),
                getQrReadyBorrowings(db),
                user.role === 'admin'
                    ? db
                          .collection<ContactSubmissionDocument>(
                              'contact_submissions',
                          )
                          .countDocuments({ status: 'Baru' })
                    : Promise.resolve(0),
            ]);

            counts['/dashboard/peminjaman/persetujuan'] =
                pendingBorrowings;
            counts['/dashboard/pengaduan'] = pendingComplaints;
            counts['/dashboard/pemeliharaan'] = maintenanceCases;
            counts['/dashboard/pengembalian/pemeriksaan'] =
                returnsWaitingForInspection;
            counts['/dashboard/peminjaman/qr-scan'] =
                qrReadyBorrowings.length;
            if (user.role === 'admin') {
                counts['/dashboard/pengaturan/pesan-kontak'] =
                    newContactSubmissions;
            }

            const [
                contactSubmissions,
                articles,
                faqs,
                testimonials,
                subscribers,
            ] = await Promise.all([
                db.collection('contact_submissions').countDocuments(),
                db.collection('landing_articles').countDocuments(),
                db.collection('landing_faqs').countDocuments(),
                db.collection('landing_testimonials').countDocuments(),
                db.collection('landing_subscribers').countDocuments(),
            ]);

            Object.assign(summary, {
                contactSubmissions,
                articles,
                faqs,
                testimonials,
                subscribers,
            });
        } else {
            const [pendingBorrowings, pendingComplaints, openReturns] =
                await Promise.all([
                    borrowings.countDocuments({
                        userId,
                        approvalStatus: 'Menunggu Persetujuan',
                    }),
                    complaints.countDocuments({
                        userId,
                        status: 'Menunggu',
                    }),
                    returns.countDocuments({
                        userId,
                        assets: {
                            $elemMatch: {
                                availableAt: { $in: [null, ''] },
                            },
                        },
                    }),
                ]);

            counts['/dashboard/peminjaman'] = pendingBorrowings;
            counts['/dashboard/pengaduan'] = pendingComplaints;
            counts['/dashboard/pengembalian'] = openReturns;

            Object.assign(summary, {
                borrowings: await borrowings.countDocuments({ userId }),
                returns: await returns.countDocuments({ userId }),
                complaints: await complaints.countDocuments({ userId }),
                assets: await db
                    .collection('assets')
                    .countDocuments({ status: 'Tersedia' }),
            });
        }

        return NextResponse.json({ counts, summary });
    } catch (error) {
        return reportManagementError('dashboard menu counts', error);
    }
}

export const GET = withActivity(GETHandler);
