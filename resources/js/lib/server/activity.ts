import 'server-only';
import { ObjectId, type AnyBulkWriteOperation, type Db } from 'mongodb';
import type { SessionUser } from './auth';
import { getDb } from './db';
import type { BorrowingDocument } from './borrowings';
import type { ReturnDocument } from './returns';
import {
    getRequestActivityContext,
    runWithRequestActivity,
    type RequestActivityContext,
} from './request-activity-context';

export type ActivitySeverity = 'info' | 'success' | 'warning' | 'error';
export type ActivityRetentionUnit = 'weeks' | 'months' | 'years';

export type ActivityRetention = {
    amount: number;
    unit: ActivityRetentionUnit;
    updatedAt?: Date;
    updatedBy?: string;
};

export type ActivityLogRecord = {
    _id?: ObjectId;
    actorId: ObjectId | null;
    actorName: string;
    actorRole: string;
    method: string;
    path: string;
    statusCode: number;
    severity: ActivitySeverity;
    description: string;
    detailActivity?: string;
    createdAt: Date;
    expiresAt: Date;
};

type ActivityLogInput = Omit<ActivityLogRecord, '_id' | 'expiresAt'>;
type ActivityLogSettingsDocument = {
    _id: 'retention';
    amount: number;
    unit: ActivityRetentionUnit;
    updatedAt: Date;
    updatedBy: ObjectId;
};

type UserForNotification = {
    _id: ObjectId;
    name: string;
    role?: string;
};

export type UserNotification = {
    _id?: ObjectId;
    userId: ObjectId;
    title: string;
    description: string;
    severity: ActivitySeverity;
    href: string;
    actorName: string;
    method: string;
    path: string;
    status: 'unread' | 'read';
    createdAt: Date;
    readAt: Date | null;
};

const defaultRetention: ActivityRetention = {
    amount: 1,
    unit: 'months',
};

function isRetentionUnit(value: unknown): value is ActivityRetentionUnit {
    return value === 'weeks' || value === 'months' || value === 'years';
}

export function addActivityRetention(
    date: Date,
    retention: Pick<ActivityRetention, 'amount' | 'unit'>,
) {
    const result = new Date(date);
    const day = result.getDate();

    if (retention.unit === 'weeks') {
        result.setDate(day + retention.amount * 7);
        return result;
    }

    if (retention.unit === 'months') {
        result.setDate(1);
        result.setMonth(result.getMonth() + retention.amount);
    } else {
        result.setDate(1);
        result.setFullYear(result.getFullYear() + retention.amount);
    }

    const lastDay = new Date(
        result.getFullYear(),
        result.getMonth() + 1,
        0,
    ).getDate();
    result.setDate(Math.min(day, lastDay));
    return result;
}

export async function readActivityRetention(db?: Db): Promise<ActivityRetention> {
    const database = db ?? (await getDb());
    const settings = await database
        .collection<ActivityLogSettingsDocument>('activity_log_settings')
        .findOne({ _id: 'retention' });

    if (
        !settings ||
        !Number.isSafeInteger(settings.amount) ||
        settings.amount < 1 ||
        !isRetentionUnit(settings.unit)
    ) {
        return defaultRetention;
    }

    return {
        amount: settings.amount,
        unit: settings.unit,
        updatedAt: settings.updatedAt,
        updatedBy: settings.updatedBy.toString(),
    };
}

export async function updateActivityRetention(
    retention: Pick<ActivityRetention, 'amount' | 'unit'>,
    updatedBy: string,
) {
    if (
        !Number.isSafeInteger(retention.amount) ||
        retention.amount < 1 ||
        retention.amount > 9999 ||
        !isRetentionUnit(retention.unit) ||
        !ObjectId.isValid(updatedBy)
    ) {
        throw new Error('Masa simpan aktivitas tidak valid.');
    }

    const db = await getDb();
    const updatedAt = new Date();
    await db.collection<ActivityLogSettingsDocument>('activity_log_settings')
        .updateOne(
            { _id: 'retention' },
            {
                $set: {
                    amount: retention.amount,
                    unit: retention.unit,
                    updatedAt,
                    updatedBy: new ObjectId(updatedBy),
                },
            },
            { upsert: true },
        );

    const logs = db.collection<ActivityLogRecord>('activity_logs');
    const cursor = logs
        .find({}, { projection: { _id: 1, createdAt: 1 } })
        .batchSize(500);
    let operations: AnyBulkWriteOperation<ActivityLogRecord>[] = [];

    for await (const log of cursor) {
        operations.push({
            updateOne: {
                filter: { _id: log._id },
                update: {
                    $set: {
                        expiresAt: addActivityRetention(
                            log.createdAt,
                            retention,
                        ),
                    },
                },
            },
        });

        if (operations.length >= 500) {
            await logs.bulkWrite(operations);
            operations = [];
        }
    }
    if (operations.length) await logs.bulkWrite(operations);

    return { ...retention, updatedAt, updatedBy };
}

export async function recordActivityLog(input: ActivityLogInput) {
    const db = await getDb();
    const retention = await readActivityRetention(db);
    await db.collection<ActivityLogRecord>('activity_logs').insertOne({
        ...input,
        expiresAt: addActivityRetention(input.createdAt, retention),
    });
}

function resourceName(path: string) {
    if (path.startsWith('/api/testimonials')) return 'testimoni';
    if (path.startsWith('/api/admin/landing/testimonials')) {
        return 'testimoni landing page';
    }
    if (path.startsWith('/api/admin/landing/subscribers')) {
        return 'email subscriber';
    }
    if (path.startsWith('/api/subscriptions')) return 'email subscriber';
    if (path.startsWith('/api/borrowings')) return 'peminjaman';
    if (path.startsWith('/api/returns')) return 'pengembalian';
    if (path.startsWith('/api/complaints')) return 'laporan kerusakan';
    if (path.startsWith('/api/profile')) return 'profil akun';
    if (path.startsWith('/api/admin/users')) return 'pengguna';
    if (path.startsWith('/api/admin/organizations')) return 'organisasi';
    if (path.startsWith('/api/admin/locations')) return 'lokasi';
    if (path.startsWith('/api/admin/rooms')) return 'ruangan';
    if (path.startsWith('/api/admin/items')) return 'barang';
    if (path.startsWith('/api/admin/assets')) return 'aset';
    if (path.startsWith('/api/activity-logs')) return 'log aktivitas';
    if (path.startsWith('/api/notifications')) return 'notifikasi';
    return 'data sistem';
}

function actionName(method: string) {
    switch (method) {
        case 'POST':
            return 'menambahkan';
        case 'PUT':
        case 'PATCH':
            return 'memperbarui';
        case 'DELETE':
            return 'menghapus';
        default:
            return 'membaca';
    }
}

function notificationDestination(path: string) {
    if (path.startsWith('/api/testimonials')) {
        return '/dashboard/pengaturan/testimoni';
    }
    if (path.startsWith('/api/admin/landing/testimonials')) {
        return '/dashboard/pengaturan/testimoni';
    }
    if (path.startsWith('/api/admin/landing/subscribers')) {
        return '/dashboard/pengaturan/subscriber';
    }
    if (path.startsWith('/api/borrowings')) return '/dashboard/peminjaman';
    if (path.startsWith('/api/returns')) return '/dashboard/pengembalian';
    if (path.startsWith('/api/complaints')) return '/dashboard/pengaduan';
    if (path.startsWith('/api/profile')) return '/dashboard/pengaturan/profil';
    if (path.startsWith('/api/admin/users')) return '/dashboard/pengguna';
    if (path.startsWith('/api/admin/organizations')) {
        return '/dashboard/pengguna/organisasi';
    }
    if (path.startsWith('/api/admin/locations')) {
        return '/dashboard/aset/lokasi';
    }
    if (path.startsWith('/api/admin/rooms')) return '/dashboard/aset/ruangan';
    if (path.startsWith('/api/admin/items')) return '/dashboard/aset/barang';
    if (path.startsWith('/api/admin/assets')) return '/dashboard/aset';
    return '/dashboard';
}

export function publicMutationDescription(title: string, actorName: string) {
    const match = /^Data (.+) (ditambahkan|dihapus|diperbarui)$/.exec(title);
    if (!match) return `${actorName} melakukan perubahan data sistem.`;

    const action =
        match[2] === 'ditambahkan'
            ? 'menambahkan'
            : match[2] === 'dihapus'
              ? 'menghapus'
              : 'memperbarui';
    return `${actorName} ${action} ${match[1]}.`;
}

function notificationContent(
    path: string,
    method: string,
    actor: SessionUser,
) {
    if (path === '/api/testimonials' && method === 'POST') {
        const description = `${actor.name} mengirim testimoni untuk ditinjau.`;
        return {
            title: 'Testimoni baru',
            description,
            publicDescription: description,
            severity: 'info' as const,
        };
    }
    if (path === '/api/borrowings' && method === 'POST') {
        const description = `${actor.name} mengirim pengajuan peminjaman aset baru.`;
        return {
            title: 'Pengajuan peminjaman baru',
            description,
            publicDescription: description,
            severity: 'warning' as const,
        };
    }
    if (path === '/api/returns' && method === 'POST') {
        const description = `${actor.name} mengirim pengajuan pengembalian aset.`;
        return {
            title: 'Pengajuan pengembalian baru',
            description,
            publicDescription: description,
            severity: 'info' as const,
        };
    }
    if (path === '/api/complaints' && method === 'POST') {
        const description = `${actor.name} mengirim laporan kerusakan aset.`;
        return {
            title: 'Laporan kerusakan baru',
            description,
            publicDescription: description,
            severity: 'warning' as const,
        };
    }

    const action = actionName(method);
    const resource = resourceName(path);
    const titleAction =
        method === 'POST'
            ? 'ditambahkan'
            : method === 'DELETE'
              ? 'dihapus'
              : 'diperbarui';
    return {
        title: `Data ${resource} ${titleAction}`,
        description: `${actor.name} ${action} ${resource} melalui ${method} ${path}.`,
        publicDescription: publicMutationDescription(
            `Data ${resource} ${titleAction}`,
            actor.name,
        ),
        severity: 'info' as const,
    };
}

export async function createMutationNotifications(
    path: string,
    method: string,
    actor: SessionUser,
) {
    if (
        method === 'GET' ||
        method === 'HEAD' ||
        method === 'OPTIONS' ||
        path.startsWith('/api/auth/') ||
        path.startsWith('/api/notifications')
    ) {
        return;
    }

    const db = await getDb();
    const qrScanCutoff = new Date(Date.now() - 60_000);
    const scannedReturnRequests =
        path === '/api/borrowings/qr-scan' &&
        method === 'POST' &&
        (actor.role === 'admin' || actor.role === 'pengelola')
            ? await db
                  .collection<ReturnDocument>('returns')
                  .find({
                      updatedAt: { $gte: qrScanCutoff },
                      assets: {
                          $elemMatch: {
                              qrProcessedBy: new ObjectId(actor.id),
                              qrProcessedAt: { $gte: qrScanCutoff },
                          },
                      },
                  })
                  .toArray()
            : [];
    const maintenanceAssets = scannedReturnRequests.flatMap(
        (returnRequest) =>
            returnRequest.assets
                .filter(
                    (asset) =>
                        asset.qrProcessedBy?.toString() === actor.id &&
                        asset.qrProcessedAt &&
                        asset.inspectionCondition &&
                        asset.inspectionCondition !== 'Baik',
                )
                .map(
                    (asset) =>
                        `${asset.name || asset.code} (${asset.inspectionCondition}) · ${returnRequest.code}`,
                ),
    );
    const content = maintenanceAssets.length
        ? {
              title: 'Kerusakan aset menunggu persetujuan',
              description:
                  `Hasil scan QR pengembalian mencatat ${maintenanceAssets.join(', ')}. ` +
                  'Status aset menjadi Diproses Maintenance sampai disetujui di Laporan Kerusakan.',
              publicDescription:
                  `Hasil scan QR pengembalian mencatat ${maintenanceAssets.join(', ')}. ` +
                  'Status aset menjadi Diproses Maintenance sampai disetujui di Laporan Kerusakan.',
              severity: 'warning' as const,
          }
        : notificationContent(path, method, actor);
    const { publicDescription, ...notificationData } = content;
    const managerNotificationPaths = [
        '/api/borrowings',
        '/api/returns',
        '/api/complaints',
        '/api/admin/assets',
        '/api/admin/items',
        '/api/admin/rooms',
        '/api/admin/locations',
    ];
    const notifyManagers =
        !path.endsWith('/clear') &&
        managerNotificationPaths.some(
            (prefix) => path === prefix || path.startsWith(`${prefix}/`),
        );
    const users = await db
        .collection<UserForNotification>('users')
        .find(
            { role: { $in: notifyManagers ? ['admin', 'pengelola'] : ['admin'] } },
            { projection: { _id: 1, role: 1 } },
        )
        .toArray();

    const createdAt = new Date();
    const pathForNotification = maintenanceAssets.length
        ? '/dashboard/pengaduan?tab=menunggu'
        : notificationDestination(path);
    const notificationCollection =
        db.collection<UserNotification>('notifications');
    const notifications: UserNotification[] = users.map((user) => {
        const isAdmin = user.role === 'admin';
        return {
            userId: user._id,
            ...notificationData,
            description: isAdmin ? content.description : publicDescription,
            href: pathForNotification,
            actorName: actor.name,
            method: isAdmin ? method : '',
            path: isAdmin ? path : '',
            status: 'unread',
            createdAt,
            readAt: null,
        };
    });

    if (
        path === '/api/borrowings' &&
        method === 'POST' &&
        actor.role === 'peminjam'
    ) {
        notifications.push({
            userId: new ObjectId(actor.id),
            title: 'Pengajuan peminjaman terkirim',
            description:
                'Pengajuan peminjaman Anda berhasil dikirim dan sedang menunggu persetujuan.',
            severity: 'success',
            href: '/dashboard/peminjaman',
            actorName: actor.name,
            method,
            path,
            status: 'unread',
            createdAt,
            readAt: null,
        });
    }

    if (
        path === '/api/returns' &&
        method === 'POST' &&
        actor.role === 'peminjam'
    ) {
        notifications.push({
            userId: new ObjectId(actor.id),
            title: 'Pengajuan pengembalian terkirim',
            description:
                'Pengajuan pengembalian aset Anda telah dikirim dan menunggu pemeriksaan.',
            severity: 'success',
            href: '/dashboard/pengembalian',
            actorName: actor.name,
            method,
            path,
            status: 'unread',
            createdAt,
            readAt: null,
        });
    }

    if (
        path === '/api/complaints' &&
        method === 'POST' &&
        actor.role === 'peminjam'
    ) {
        notifications.push({
            userId: new ObjectId(actor.id),
            title: 'Laporan kerusakan terkirim',
            description:
                'Laporan kerusakan aset Anda telah dikirim kepada pengelola.',
            severity: 'success',
            href: '/dashboard/pengaduan',
            actorName: actor.name,
            method,
            path,
            status: 'unread',
            createdAt,
            readAt: null,
        });
    }

    if (
        path === '/api/testimonials' &&
        method === 'POST' &&
        actor.role === 'peminjam'
    ) {
        notifications.push({
            userId: new ObjectId(actor.id),
            title: 'Testimoni terkirim',
            description:
                'Testimoni Anda berhasil dikirim dan sedang menunggu peninjauan.',
            severity: 'success',
            href: '/dashboard/pengembalian/testimoni',
            actorName: actor.name,
            method,
            path,
            status: 'unread',
            createdAt,
            readAt: null,
        });
    }

    const borrowingMutationId = path.match(
        /^\/api\/borrowings\/([a-f\d]{24})$/i,
    )?.[1];
    if (
        method === 'DELETE' &&
        borrowingMutationId &&
        actor.role === 'peminjam'
    ) {
        const borrowing = await db
            .collection<BorrowingDocument>('borrowings')
            .findOne(
                { _id: new ObjectId(borrowingMutationId) },
                { projection: { code: 1, userId: 1 } },
            );
        if (borrowing && borrowing.userId.toString() === actor.id) {
            notifications.push({
                userId: borrowing.userId,
                title: 'Pengajuan peminjaman dibatalkan',
                description: `Pengajuan peminjaman ${borrowing.code} berhasil dibatalkan.`,
                severity: 'success',
                href: '/dashboard/peminjaman',
                actorName: actor.name,
                method,
                path,
                status: 'unread',
                createdAt,
                readAt: null,
            });
        }
    }

    const borrowingDecisionId = path.match(
        /^\/api\/borrowings\/([a-f\d]{24})$/i,
    )?.[1];
    if (method === 'PATCH' && borrowingDecisionId) {
        const borrowing = await db
            .collection<BorrowingDocument>('borrowings')
            .findOne(
                { _id: new ObjectId(borrowingDecisionId) },
                {
                    projection: {
                        userId: 1,
                        code: 1,
                        approvalStatus: 1,
                    },
                },
            );

        if (
            borrowing?.approvalStatus === 'Disetujui' ||
            borrowing?.approvalStatus === 'Tidak Disetujui'
        ) {
            const approved = borrowing.approvalStatus === 'Disetujui';
            notifications.push({
                userId: borrowing.userId,
                title: approved
                    ? 'Pengajuan peminjaman disetujui'
                    : 'Pengajuan peminjaman tidak disetujui',
                description: approved
                    ? `Pengajuan ${borrowing.code} Anda telah disetujui.`
                    : `Pengajuan ${borrowing.code} Anda tidak disetujui.`,
                severity: approved ? 'success' : 'warning',
                href: '/dashboard/peminjaman',
                actorName: actor.name,
                method,
                path,
                status: 'unread',
                createdAt,
                readAt: null,
            });
        }
    }

    const complaintMutationId = path.match(
        /^\/api\/complaints\/([a-f\d]{24})$/i,
    )?.[1];
    if (method === 'PATCH' && complaintMutationId) {
        const complaint = await db
            .collection<{
                _id: ObjectId;
                userId: ObjectId;
                code: string;
                status: string;
                followUp: string;
                updatedAt: Date;
            }>('complaints')
            .findOne({ _id: new ObjectId(complaintMutationId) });
        if (complaint) {
            const updatedAt =
                complaint.updatedAt instanceof Date
                    ? complaint.updatedAt.getTime()
                    : createdAt.getTime();
            const eventPath =
                `/events/complaints/${complaintMutationId}/` +
                updatedAt;
            const existing = await notificationCollection.findOne({
                userId: complaint.userId,
                path: eventPath,
            });
            if (!existing) {
                notifications.push({
                    userId: complaint.userId,
                    title: 'Status laporan kerusakan diperbarui',
                    description:
                        `Laporan ${complaint.code} Anda kini berstatus ${complaint.status}.` +
                        (complaint.followUp
                            ? ` Catatan pengelola: ${complaint.followUp}`
                            : ''),
                    severity:
                        complaint.status === 'Ditolak' ? 'warning' : 'info',
                    href: '/dashboard/pengaduan/riwayat',
                    actorName: actor.name,
                    method: '',
                    path: eventPath,
                    status: 'unread',
                    createdAt,
                    readAt: null,
                });
            }
        }
    }

    const returnInspectionId = path.match(
        /^\/api\/returns\/([a-f\d]{24})\/inspection$/i,
    )?.[1];
    if (method === 'PATCH' && returnInspectionId) {
        const returnRequest = await db
            .collection<ReturnDocument>('returns')
            .findOne({ _id: new ObjectId(returnInspectionId) });
        if (
            Array.isArray(returnRequest?.assets) &&
            returnRequest.assets.length > 0 &&
            returnRequest.assets.every((asset) => Boolean(asset.inspectedAt))
        ) {
            const eventPath =
                `/events/returns/${returnInspectionId}/inspection-complete/` +
                (returnRequest.updatedAt?.getTime() ?? createdAt.getTime());
            const existing = await notificationCollection.findOne({
                userId: returnRequest.userId,
                path: eventPath,
            });
            if (!existing) {
                notifications.push({
                    userId: returnRequest.userId,
                    title: 'Pemeriksaan pengembalian selesai',
                    description:
                        `Seluruh aset pada pengembalian ${returnRequest.code} telah diperiksa.`,
                    severity: 'success',
                    href: '/dashboard/pengembalian',
                    actorName: actor.name,
                    method: '',
                    path: eventPath,
                    status: 'unread',
                    createdAt,
                    readAt: null,
                });
            }
        }
    }

    if (
        path === '/api/borrowings/qr-scan' &&
        method === 'POST' &&
        (actor.role === 'admin' || actor.role === 'pengelola')
    ) {
        for (const returnRequest of scannedReturnRequests) {
            if (
                !Array.isArray(returnRequest.assets) ||
                returnRequest.assets.length === 0 ||
                !returnRequest.assets.every((asset) =>
                    Boolean(asset.qrProcessedAt || asset.availableAt),
                )
            ) {
                continue;
            }

            const eventPath =
                `/events/returns/${returnRequest._id.toString()}/processed`;
            const existing = await notificationCollection.findOne({
                userId: returnRequest.userId,
                path: eventPath,
            });
            if (existing) continue;

            notifications.push({
                userId: returnRequest.userId,
                title: 'Pengembalian selesai diproses',
                description:
                    `Pengembalian ${returnRequest.code} telah diproses melalui QR sesuai hasil pemeriksaan aset.`,
                severity: 'success',
                href: '/dashboard/pengembalian',
                actorName: actor.name,
                method: '',
                path: eventPath,
                status: 'unread',
                createdAt,
                readAt: null,
            });
        }
    }

    if (notifications.length) {
        await notificationCollection.insertMany(notifications);
    }
}

export async function ensureBorrowingDeadlineNotifications(
    db: Db,
    user: SessionUser,
) {
    if (user.role !== 'peminjam') return;

    const borrowings = db.collection<BorrowingDocument>('borrowings');
    const notifications = db.collection<UserNotification>('notifications');
    const userId = new ObjectId(user.id);
    const now = new Date();
    const today = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
    );

    const activeBorrowings = await borrowings
        .find({
            userId,
            approvalStatus: 'Disetujui',
        })
        .toArray();

    for (const borrowing of activeBorrowings) {
        const dueDate = new Date(`${borrowing.returnDate}T23:59:59`);
        if (Number.isNaN(dueDate.getTime())) continue;

        const remainingDays = Math.ceil(
            (dueDate.getTime() - today.getTime()) / 86_400_000,
        );
        if (remainingDays < 0 || remainingDays > 3) continue;

        const reminderPath =
            `/reminders/borrowings/${borrowing._id.toString()}/` +
            (remainingDays === 0 ? 'due-today' : 'due-soon');
        const existing = await notifications.findOne({
            userId,
            path: reminderPath,
        });
        if (existing) continue;

        await notifications.insertOne({
            userId,
            title:
                remainingDays === 0
                    ? 'Batas waktu pengembalian hari ini'
                    : 'Pengembalian aset segera',
            description:
                remainingDays === 0
                    ? `Pengembalian ${borrowing.code} jatuh tempo hari ini.`
                    : `Pengembalian ${borrowing.code} jatuh tempo dalam ${remainingDays} hari.`,
            severity: 'warning',
            href: '/dashboard/pengembalian',
            actorName: 'Sistem FAMS',
            method: 'REMINDER',
            path: reminderPath,
            status: 'unread',
            createdAt: new Date(),
            readAt: null,
        });
    }
}

function activityDescription(path: string, method: string, statusCode: number) {
    return `${method} ${path} · HTTP ${statusCode}`;
}

function humanResource(path: string) {
    if (path === '/dashboard' || path.startsWith('/dashboard/')) {
        const labels: [string, string][] = [
            ['/dashboard/pengaturan/profil', 'halaman profil'],
            ['/dashboard/pengaturan/pesan-kontak', 'halaman pesan kontak'],
            ['/dashboard/pengaturan/artikel', 'halaman pengaturan artikel'],
            ['/dashboard/pengaturan/faq', 'halaman pengaturan FAQ'],
            ['/dashboard/pengaturan/testimoni', 'halaman pengaturan testimoni'],
            ['/dashboard/pengaturan/subscriber', 'halaman daftar subscriber'],
            ['/dashboard/pengaturan', 'halaman pengaturan'],
            ['/dashboard/pengguna/organisasi', 'halaman data organisasi'],
            ['/dashboard/pengguna', 'halaman data pengguna'],
            ['/dashboard/log-aktivitas', 'halaman log aktivitas'],
            ['/dashboard/notifikasi', 'halaman notifikasi'],
            ['/dashboard/laporan', 'halaman laporan'],
            ['/dashboard/pemeliharaan', 'halaman pemeliharaan'],
            ['/dashboard/pengaduan', 'halaman pengaduan'],
            ['/dashboard/pengembalian', 'halaman pengembalian'],
            ['/dashboard/peminjaman', 'halaman peminjaman'],
            ['/dashboard/aset/katalog', 'halaman katalog aset'],
            ['/dashboard/aset/barang', 'halaman data barang'],
            ['/dashboard/aset/ruangan', 'halaman data ruangan'],
            ['/dashboard/aset/lokasi', 'halaman data lokasi'],
            ['/dashboard/aset', 'halaman data aset'],
        ];
        return labels.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1] ?? 'halaman dashboard';
    }
    if (path.startsWith('/api/admin/users')) return 'data pengguna';
    if (path.startsWith('/api/admin/organizations')) return 'data organisasi';
    if (path.startsWith('/api/admin/locations')) return 'data lokasi';
    if (path.startsWith('/api/admin/rooms')) return 'data ruangan';
    if (path.startsWith('/api/admin/items')) return 'data barang';
    if (path.startsWith('/api/admin/assets')) return 'data aset';
    if (path.startsWith('/api/admin/landing/articles')) return 'artikel landing page';
    if (path.startsWith('/api/admin/landing/faqs')) return 'FAQ landing page';
    if (path.startsWith('/api/admin/landing/testimonials')) return 'testimoni landing page';
    if (path.startsWith('/api/admin/landing/subscribers')) return 'daftar subscriber';
    if (path.startsWith('/api/admin/contact-submissions')) return 'pesan kontak';
    if (path.startsWith('/api/borrowings')) return 'peminjaman aset';
    if (path.startsWith('/api/returns')) return 'pengembalian aset';
    if (path.startsWith('/api/complaints')) return 'laporan kerusakan';
    if (path.startsWith('/api/maintenance')) return 'jadwal pemeliharaan';
    if (path.startsWith('/api/profile')) return 'profil akun';
    if (path.startsWith('/api/notifications')) return 'notifikasi';
    if (path.startsWith('/api/activity-logs')) return 'log aktivitas';
    if (path.startsWith('/api/catalog')) return 'katalog aset';
    if (path.startsWith('/api/testimonials')) return 'testimoni';
    if (path.startsWith('/api/subscriptions')) return 'langganan email';
    if (path.startsWith('/api/contact')) return 'pesan kontak';
    if (path.startsWith('/api/landing/bookings')) return 'kalender peminjaman';
    if (path.startsWith('/api/landing')) return 'konten landing page';
    if (path.startsWith('/api/auth')) return 'akun dan autentikasi';
    return 'sistem FAMS';
}

export function humanActivityDetail(
    path: string,
    method: string,
    statusCode: number,
) {
    const resource = humanResource(path);
    if (statusCode >= 500) {
        return `Sistem mengalami gangguan saat memproses ${resource}. Aksi tidak selesai dan perlu ditinjau oleh administrator.`;
    }
    if (statusCode >= 400) {
        const action =
            method === 'DELETE'
                ? 'menghapus'
                : method === 'POST'
                  ? 'menambahkan'
                  : method === 'GET'
                    ? 'melihat'
                    : 'memperbarui';
        return `Percobaan ${action} ${resource} tidak dapat diselesaikan. Periksa data atau izin pengguna.`;
    }

    if (method === 'GET' || method === 'HEAD') {
        return `Melihat atau memuat ${resource}.`;
    }
    if (method === 'POST') {
        if (path.startsWith('/api/auth')) return 'Menambahkan atau memulai proses akun pada autentikasi.';
        if (path === '/api/borrowings/qr-scan') return 'Memproses penyerahan atau pengembalian aset melalui QR peminjaman.';
        if (path.startsWith('/api/borrowings')) return 'Mengajukan peminjaman aset baru dan menambahkannya ke daftar menunggu persetujuan.';
        if (path.startsWith('/api/returns')) return 'Mengajukan pengembalian aset untuk pemeriksaan pengelola.';
        if (path.startsWith('/api/complaints')) return 'Mengirim laporan kerusakan atau pengaduan pemeliharaan aset.';
        if (path.startsWith('/api/maintenance')) return 'Menambahkan atau memperbarui jadwal pemeliharaan aset.';
        if (path.startsWith('/api/testimonials')) return 'Mengirim testimoni penggunaan aset.';
        if (path.startsWith('/api/subscriptions')) return 'Menambahkan alamat email ke daftar subscriber.';
        if (path.startsWith('/api/contact')) return 'Mengirim pesan melalui formulir kontak.';
        return `Menambahkan data baru pada ${resource}.`;
    }
    if (method === 'DELETE') {
        if (path === '/api/notifications') return 'Menghapus seluruh notifikasi pada akun yang sedang digunakan.';
        if (path.startsWith('/api/activity-logs')) return 'Menghapus seluruh riwayat log aktivitas berdasarkan permintaan administrator.';
        if (path.startsWith('/api/borrowings')) return 'Membatalkan pengajuan peminjaman yang masih dapat dibatalkan.';
        return `Menghapus atau membatalkan ${resource}.`;
    }
    if (method === 'PATCH' || method === 'PUT') {
        if (path.startsWith('/api/borrowings/approval') || /\/api\/borrowings\/[a-f\d]{24}$/i.test(path)) {
            return 'Memproses keputusan persetujuan atau pembaruan status peminjaman aset.';
        }
        if (path.startsWith('/api/returns')) return 'Memperbarui pemeriksaan atau status pengembalian aset.';
        if (path.startsWith('/api/complaints')) return 'Memperbarui status penanganan laporan kerusakan.';
        if (path.startsWith('/api/maintenance')) return 'Memperbarui jadwal atau hasil pemeliharaan aset.';
        if (path.startsWith('/api/profile')) return 'Memperbarui data profil, foto, atau password akun.';
        if (path.startsWith('/api/notifications')) return 'Menandai notifikasi sebagai sudah dibaca.';
        if (path.startsWith('/api/activity-logs/retention')) return 'Mengubah masa penyimpanan log aktivitas.';
        return `Memperbarui ${resource}.`;
    }
    return `Melakukan aksi pada ${resource}.`;
}

function severityFor(method: string, statusCode: number): ActivitySeverity {
    if (statusCode >= 500) return 'error';
    if (statusCode >= 400) return 'warning';
    if (method === 'GET' || method === 'HEAD') return 'info';
    return 'success';
}

async function writeRequestActivity(
    context: RequestActivityContext,
    statusCode: number,
) {
    const user = context.user;
    try {
        await recordActivityLog({
            actorId: user ? new ObjectId(user.id) : null,
            actorName: user?.name ?? 'Pengunjung',
            actorRole: user?.role ?? 'guest',
            method: context.method,
            path: context.path,
            statusCode,
            severity: severityFor(context.method, statusCode),
            description: activityDescription(
                context.path,
                context.method,
                statusCode,
            ),
            detailActivity: humanActivityDetail(
                context.path,
                context.method,
                statusCode,
            ),
            createdAt: new Date(),
        });
    } catch (error) {
        console.error('Failed to write activity log:', error);
    }
}

export function withActivity<Args extends [Request, ...unknown[]]>(
    handler: (...args: Args) => Promise<Response>,
) {
    return async (...args: Args) => {
        const request = args[0];
        const context: RequestActivityContext = {
            path: new URL(request.url).pathname,
            method: request.method,
            user: null,
            resolved: false,
        };

        return runWithRequestActivity(context, async () => {
            let response: Response;
            try {
                response = await handler(...args);
            } catch (error) {
                await writeRequestActivity(context, 500);
                throw error;
            }

            await writeRequestActivity(context, response.status);
            if (response.ok && context.user) {
                try {
                    await createMutationNotifications(
                        context.path,
                        context.method,
                        context.user,
                    );
                } catch (error) {
                    console.error('Failed to create mutation notification:', error);
                }
            }
            return response;
        });
    };
}

export async function recordPageActivity(
    user: SessionUser,
    path: string,
    method = 'GET',
) {
    await recordActivityLog({
        actorId: new ObjectId(user.id),
        actorName: user.name,
        actorRole: user.role,
        method,
        path,
        statusCode: 200,
        severity: 'info',
        description: activityDescription(path, method, 200),
        detailActivity: humanActivityDetail(path, method, 200),
        createdAt: new Date(),
    });
}

export function currentRequestActivityContext() {
    return getRequestActivityContext();
}
