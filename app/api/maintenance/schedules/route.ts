import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import {
    ensureAssetDataModel,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';
import type { ManagedUserDocument } from '@/lib/server/user-management';
import type {
    ComplaintDocument,
    MaintenanceScheduleDocument,
} from '../../complaints/route';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

function toIso(value: Date | string) {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
}

function displayComplaint(complaint: ComplaintDocument) {
    return {
        id: complaint._id.toString(),
        code: complaint.code,
        status: complaint.status,
        title: complaint.title,
        description: complaint.description,
        priority: complaint.priority,
        reporter: complaint.reporter,
        assetId: complaint.assetId,
        assetCode: complaint.assetCode,
        assetName: complaint.assetName,
        category: complaint.category,
        location: complaint.location,
        conditionAtReport: complaint.conditionAtReport,
        reportedAt: toIso(complaint.reportedAt),
        followUp: complaint.followUp,
        maintenanceSchedule: complaint.maintenanceSchedule
            ? {
                  date: complaint.maintenanceSchedule.date,
                  startTime: complaint.maintenanceSchedule.startTime,
                  endTime: complaint.maintenanceSchedule.endTime,
                  technician: complaint.maintenanceSchedule.technician,
                  notes: complaint.maintenanceSchedule.notes,
                  updatedAt: toIso(
                      complaint.maintenanceSchedule.updatedAt,
                  ),
              }
            : null,
        history: (complaint.history ?? []).map((event) => ({
            status: event.status,
            action: event.action,
            note: event.note,
            actor: event.actorName,
            date: toIso(event.createdAt),
        })),
    };
}

function isValidDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

export async function GET() {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const db = await getDb();
        const complaints = await db
            .collection<ComplaintDocument>('complaints')
            .find({
                $or: [
                    { status: 'Diproses' },
                    { maintenanceSchedule: { $exists: true } },
                ],
            })
            .sort({ 'maintenanceSchedule.date': 1, updatedAt: -1 })
            .toArray();

        return NextResponse.json({
            complaints: complaints.map(displayComplaint),
        });
    } catch (error) {
        return reportManagementError('maintenance schedule listing', error);
    }
}

export async function POST(request: Request) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;
        if (!ObjectId.isValid(access.user.id)) {
            return errorResponse('Identitas pengelola tidak valid.', 401);
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Data jadwal pemeliharaan tidak valid.', 400);
        }
        const complaintId =
            typeof payload === 'object' &&
            payload !== null &&
            'complaintId' in payload &&
            typeof payload.complaintId === 'string'
                ? payload.complaintId
                : '';
        const date =
            typeof payload === 'object' &&
            payload !== null &&
            'date' in payload &&
            typeof payload.date === 'string'
                ? payload.date
                : '';
        const startTime =
            typeof payload === 'object' &&
            payload !== null &&
            'startTime' in payload &&
            typeof payload.startTime === 'string'
                ? payload.startTime
                : '';
        const endTime =
            typeof payload === 'object' &&
            payload !== null &&
            'endTime' in payload &&
            typeof payload.endTime === 'string'
                ? payload.endTime
                : '';
        const technician =
            typeof payload === 'object' &&
            payload !== null &&
            'technician' in payload &&
            typeof payload.technician === 'string'
                ? payload.technician.trim()
                : '';
        const notes =
            typeof payload === 'object' &&
            payload !== null &&
            'notes' in payload &&
            typeof payload.notes === 'string'
                ? payload.notes.trim()
                : '';

        const today = new Date().toISOString().slice(0, 10);
        if (
            !ObjectId.isValid(complaintId) ||
            !isValidDate(date) ||
            date < today ||
            !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
            !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
            endTime <= startTime ||
            technician.length < 2 ||
            technician.length > 120 ||
            notes.length > 1000
        ) {
            return errorResponse(
                'Lengkapi aset, tanggal, jam, dan teknisi. Jadwal harus valid dan tidak boleh di masa lalu.',
            );
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const complaintCollection =
            db.collection<ComplaintDocument>('complaints');
        const complaintObjectId = new ObjectId(complaintId);
        const complaint = await complaintCollection.findOne({
            _id: complaintObjectId,
            status: 'Diproses',
        });
        if (!complaint) {
            return errorResponse(
                'Jadwal hanya dapat dibuat untuk pengaduan yang sedang dalam maintenance.',
                409,
            );
        }

        const asset = await db
            .collection<AssetDocument>('assets')
            .findOne({ _id: new ObjectId(complaint.assetId) });
        if (!asset || asset.status !== 'Maintenance') {
            return errorResponse(
                'Aset terkait tidak lagi berstatus Maintenance.',
                409,
            );
        }

        const user = await db
            .collection<ManagedUserDocument>('users')
            .findOne(
                { _id: new ObjectId(access.user.id) },
                { projection: { name: 1 } },
            );
        const actorName = user?.name || access.user.name;
        const now = new Date();
        const schedule: MaintenanceScheduleDocument = {
            date,
            startTime,
            endTime,
            technician,
            notes,
            scheduledBy: new ObjectId(access.user.id),
            updatedAt: now,
        };
        const action = complaint.maintenanceSchedule
            ? 'Jadwal pemeliharaan diubah'
            : 'Jadwal pemeliharaan ditetapkan';
        const scheduleNote = [
            `${date} pukul ${startTime}-${endTime}`,
            `Teknisi: ${technician}`,
            notes,
        ]
            .filter(Boolean)
            .join(' · ');
        const historyEvent: ComplaintDocument['history'][number] = {
            status: 'Diproses' as const,
            action,
            note: scheduleNote,
            actorId: new ObjectId(access.user.id),
            actorName,
            createdAt: now,
        };

        const result = await complaintCollection.updateOne(
            { _id: complaintObjectId, status: 'Diproses' },
            {
                $set: {
                    maintenanceSchedule: schedule,
                    updatedAt: now,
                },
                $push: { history: historyEvent },
            },
        );
        if (result.modifiedCount !== 1) {
            return errorResponse(
                'Status pengaduan berubah. Muat ulang data sebelum menyimpan jadwal.',
                409,
            );
        }

        return NextResponse.json({
            complaint: displayComplaint({
                ...complaint,
                maintenanceSchedule: schedule,
                updatedAt: now,
                history: [...(complaint.history ?? []), historyEvent],
            }),
        });
    } catch (error) {
        return reportManagementError('maintenance schedule update', error);
    }
}
