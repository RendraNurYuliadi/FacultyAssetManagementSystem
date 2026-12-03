import {
    humanActivityDetail,
    withActivity,
    type ActivityLogRecord,
} from '@/lib/server/activity';
import { type Filter } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type CountRow = { _id: string; count: number };

function isValidDay(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

async function GETHandler(request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const query = new URL(request.url).searchParams;
        const from = query.get('from') ?? '';
        const to = query.get('to') ?? '';
        if (
            (from && !isValidDay(from)) ||
            (to && !isValidDay(to)) ||
            (from && to && from > to)
        ) {
            return NextResponse.json(
                { message: 'Rentang tanggal laporan aktivitas tidak valid.' },
                { status: 400 },
            );
        }

        const filter: Filter<ActivityLogRecord> = {};
        if (from || to) {
            const createdAt: { $gte?: Date; $lt?: Date } = {};
            if (from) createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
            if (to) {
                createdAt.$lt = new Date(`${to}T00:00:00.000Z`);
                createdAt.$lt.setUTCDate(createdAt.$lt.getUTCDate() + 1);
            }
            filter.createdAt = createdAt;
        }

        const db = await getDb();
        const logs = db.collection<ActivityLogRecord>('activity_logs');
        const [total, failures, byMethod, bySeverity, byPath, byMonth, recent] =
            await Promise.all([
                logs.countDocuments(filter),
                logs.countDocuments({ ...filter, statusCode: { $gte: 400 } }),
                logs
                    .aggregate<CountRow>([
                        { $match: filter },
                        { $group: { _id: '$method', count: { $sum: 1 } } },
                        { $sort: { count: -1 } },
                    ])
                    .toArray(),
                logs
                    .aggregate<CountRow>([
                        { $match: filter },
                        { $group: { _id: '$severity', count: { $sum: 1 } } },
                        { $sort: { count: -1 } },
                    ])
                    .toArray(),
                logs
                    .aggregate<CountRow>([
                        { $match: filter },
                        {
                            $group: {
                                _id: '$path',
                                count: { $sum: 1 },
                            },
                        },
                        { $sort: { count: -1 } },
                        { $limit: 8 },
                    ])
                    .toArray(),
                logs
                    .aggregate<CountRow>([
                        { $match: filter },
                        {
                            $group: {
                                _id: {
                                    $dateToString: {
                                        format: '%Y-%m',
                                        date: '$createdAt',
                                        timezone: 'UTC',
                                    },
                                },
                                count: { $sum: 1 },
                            },
                        },
                        { $sort: { _id: 1 } },
                    ])
                    .toArray(),
                logs
                    .find(filter)
                    .sort({ createdAt: -1 })
                    .limit(100)
                    .toArray(),
            ]);

        return NextResponse.json({
            total,
            failures,
            byMethod,
            bySeverity,
            byPath,
            byMonth,
            logs: recent.map((log) => ({
                id: log._id?.toString(),
                actorId: log.actorId?.toString() ?? null,
                actorName: log.actorName,
                actorRole: log.actorRole,
                method: log.method,
                path: log.path,
                statusCode: log.statusCode,
                severity: log.severity,
                description: log.description,
                detailActivity:
                    log.detailActivity ??
                    humanActivityDetail(log.path, log.method, log.statusCode),
                createdAt: log.createdAt.toISOString(),
            })),
        });
    } catch (error) {
        return reportManagementError('activity log report', error);
    }
}

export const GET = withActivity(GETHandler);
