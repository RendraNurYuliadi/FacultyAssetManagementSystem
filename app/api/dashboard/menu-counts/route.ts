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
import { ensureReturnMaintenanceCases } from '@/lib/server/return-maintenance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ComplaintCountDocument = {
    userId: ObjectId;
    status: 'Menunggu' | 'Diproses' | 'Selesai' | 'Ditolak';
    sourceReturnAssetKey?: string;
};

type DashboardSummary = {
    assets: number;
    items: number;
    rooms: number;
    locations: number;
    users: number;
    organizations: number;
    borrowings: number;
    returns: number;
    complaints: number;
    unreadNotifications: number;
    contactSubmissions: number;
    articles: number;
    faqs: number;
    testimonials: number;
    subscribers: number;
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
        if (user.role === 'admin' || user.role === 'pengelola') {
            await ensureReturnMaintenanceCases(db, {
                notifyManagers: true,
            });
        }

        const unreadNotificationCount = await db
            .collection<{ userId: ObjectId; status: string }>('notifications')
            .countDocuments({ userId, status: 'unread' });
        const summary: DashboardSummary = {
            assets: 0,
            items: 0,
            rooms: 0,
            locations: 0,
            users: 0,
            organizations: 0,
            borrowings: 0,
            returns: 0,
            complaints: 0,
            unreadNotifications: unreadNotificationCount,
            contactSubmissions: 0,
            articles: 0,
            faqs: 0,
            testimonials: 0,
            subscribers: 0,
        };
        const counts: Record<string, number> = {
            '/dashboard/notifikasi': unreadNotificationCount,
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
                complaints.countDocuments({
                    status: 'Diproses',
                }),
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

            const [assets, items, rooms, locations] = await Promise.all([
                db.collection('assets').countDocuments(),
                db.collection('items').countDocuments(),
                db.collection('rooms').countDocuments(),
                db.collection('locations').countDocuments(),
            ]);
            Object.assign(summary, { assets, items, rooms, locations });

            if (user.role === 'admin') {
                const [
                    users,
                    organizations,
                    borrowingsTotal,
                    returnsTotal,
                    complaintsTotal,
                    contactSubmissions,
                    articles,
                    faqs,
                    testimonials,
                    subscribers,
                ] = await Promise.all([
                    db.collection('users').countDocuments(),
                    db.collection('organizations').countDocuments(),
                    borrowings.countDocuments(),
                    returns.countDocuments(),
                    complaints.countDocuments(),
                    db.collection('contact_submissions').countDocuments(),
                    db.collection('landing_articles').countDocuments(),
                    db.collection('landing_faqs').countDocuments(),
                    db.collection('landing_testimonials').countDocuments(),
                    db.collection('landing_subscribers').countDocuments(),
                ]);
                Object.assign(summary, {
                    users,
                    organizations,
                    borrowings: borrowingsTotal,
                    returns: returnsTotal,
                    complaints: complaintsTotal,
                    contactSubmissions,
                    articles,
                    faqs,
                    testimonials,
                    subscribers,
                });
            }
        } else {
            const [
                pendingBorrowings,
                pendingComplaints,
                openReturns,
                borrowingsTotal,
                returnsTotal,
                complaintsTotal,
                availableAssets,
            ] = await Promise.all([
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
                            qrProcessedAt: { $in: [null, ''] },
                        },
                    },
                }),
                borrowings.countDocuments({ userId }),
                returns.countDocuments({ userId }),
                complaints.countDocuments({ userId }),
                db
                    .collection('assets')
                    .countDocuments({ status: 'Tersedia' }),
            ]);

            counts['/dashboard/peminjaman'] = pendingBorrowings;
            counts['/dashboard/pengaduan'] = pendingComplaints;
            counts['/dashboard/pengembalian'] = openReturns;
            Object.assign(summary, {
                assets: availableAssets,
                borrowings: borrowingsTotal,
                returns: returnsTotal,
                complaints: complaintsTotal,
            });
        }

        return NextResponse.json({ counts, summary });
    } catch (error) {
        return reportManagementError('dashboard menu counts', error);
    }
}

export const GET = withActivity(GETHandler);
