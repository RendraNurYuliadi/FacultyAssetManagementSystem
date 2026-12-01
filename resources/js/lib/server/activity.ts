import 'server-only';
import { ObjectId, type AnyBulkWriteOperation, type Db } from 'mongodb';
import type { SessionUser } from './auth';
import { getDb } from './db';
import type { BorrowingDocument } from './borrowings';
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
    if (path.startsWith('/api/rfid')) return 'RFID';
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
    if (path.startsWith('/api/rfid')) return '/dashboard/rfid';
    return '/dashboard';
}

function notificationContent(
    path: string,
    method: string,
    actor: SessionUser,
) {
    if (path === '/api/testimonials' && method === 'POST') {
        return {
            title: 'Testimoni baru',
            description: `${actor.name} mengirim testimoni untuk ditinjau.`,
            severity: 'info' as const,
        };
    }
    if (path === '/api/borrowings' && method === 'POST') {
        return {
            title: 'Pengajuan peminjaman baru',
            description: `${actor.name} mengirim pengajuan peminjaman aset baru.`,
            severity: 'warning' as const,
        };
    }
    if (path === '/api/returns' && method === 'POST') {
        return {
            title: 'Pengajuan pengembalian baru',
            description: `${actor.name} mengirim pengajuan pengembalian aset.`,
            severity: 'info' as const,
        };
    }
    if (path === '/api/complaints' && method === 'POST') {
        return {
            title: 'Laporan kerusakan baru',
            description: `${actor.name} mengirim laporan kerusakan aset.`,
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
    const adminOnlyPath =
        path === '/api/testimonials' ||
        path.startsWith('/api/admin/landing/testimonials') ||
        path.startsWith('/api/admin/landing/subscribers');
    const recipientFilter = adminOnlyPath
        ? { role: 'admin' }
        : { role: { $in: ['admin', 'pengelola'] } };
    const users = await db
        .collection<UserForNotification>('users')
        .find(recipientFilter, { projection: { _id: 1 } })
        .toArray();

    const content = notificationContent(path, method, actor);
    const createdAt = new Date();
    const pathForNotification = notificationDestination(path);
    const notifications: UserNotification[] = users.map((user) => ({
        userId: user._id,
        ...content,
        href: pathForNotification,
        actorName: actor.name,
        method,
        path,
        status: 'unread' as const,
        createdAt,
        readAt: null,
    }));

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

    if (notifications.length) {
        await db
            .collection<UserNotification>('notifications')
            .insertMany(notifications);
    }
}

function activityDescription(path: string, method: string, statusCode: number) {
    return `${method} ${path} · HTTP ${statusCode}`;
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
        createdAt: new Date(),
    });
}

export function currentRequestActivityContext() {
    return getRequestActivityContext();
}
