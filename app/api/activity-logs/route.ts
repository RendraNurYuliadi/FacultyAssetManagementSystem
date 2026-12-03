import {
    humanActivityDetail,
    withActivity,
    type ActivityLogRecord,
} from '@/lib/server/activity';
import { ObjectId, type Filter } from 'mongodb';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const severities = ['info', 'success', 'warning', 'error'] as const;
const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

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
        const page = Number(query.get('page') ?? 1);
        const requestedLimit = Number(query.get('limit') ?? 50);
        const search = query.get('search')?.trim() ?? '';
        const severity = query.get('severity') ?? '';
        const method = query.get('method') ?? '';
        const from = query.get('from') ?? '';
        const to = query.get('to') ?? '';
        if (
            !Number.isInteger(page) ||
            page < 1 ||
            !Number.isInteger(requestedLimit) ||
            requestedLimit < 1 ||
            (severity && !severities.includes(severity as (typeof severities)[number])) ||
            (method && !methods.includes(method)) ||
            (from && !isValidDay(from)) ||
            (to && !isValidDay(to)) ||
            (from && to && from > to)
        ) {
            return NextResponse.json(
                { message: 'Filter log aktivitas tidak valid.' },
                { status: 400 },
            );
        }

        const filter: Filter<ActivityLogRecord> = {};
        if (severity) {
            filter.severity = severity as ActivityLogRecord['severity'];
        }
        if (method) filter.method = method;
        if (search) {
            const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const expression = new RegExp(escaped, 'i');
            filter.$or = [
                { actorName: expression },
                { actorRole: expression },
                { path: expression },
                { description: expression },
                { detailActivity: expression },
            ];
        }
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
        const collection = db.collection<ActivityLogRecord>('activity_logs');
        const limit = Math.min(requestedLimit, 100);
        const [logs, total] = await Promise.all([
            collection
                .find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .toArray(),
            collection.countDocuments(filter),
        ]);

        return NextResponse.json({
            logs: logs.map((log) => ({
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
            total,
            page,
            limit,
        });
    } catch (error) {
        return reportManagementError('activity log listing', error);
    }
}

async function DELETEHandler(_request: Request) {
    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const result = await (await getDb())
            .collection<ActivityLogRecord>('activity_logs')
            .deleteMany({});

        return NextResponse.json({ deletedCount: result.deletedCount });
    } catch (error) {
        return reportManagementError('activity log deletion', error);
    }
}

export const GET = withActivity(GETHandler);
export const DELETE = withActivity(DELETEHandler);
