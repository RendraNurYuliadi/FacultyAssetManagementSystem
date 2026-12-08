import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError } from '@/lib/server/management';
import {
    authorizeRfidDeviceRequest,
    RFID_DEVICE_ID,
    RFID_DEVICE_STATUS_COLLECTION,
    type RfidDeviceEvent,
    type RfidDeviceState,
    type RfidDeviceStatusDocument,
} from '@/lib/server/rfid-device-control';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isRfidDeviceState(value: unknown): value is RfidDeviceState {
    return (
        value === 'ready' ||
        value === 'processing' ||
        value === 'success' ||
        value === 'failed'
    );
}

function errorResponse(message: string, status: number) {
    return NextResponse.json(
        { message },
        { status, headers: { 'Cache-Control': 'no-store' } },
    );
}

export async function POST(request: Request) {
    try {
        const authorized = authorizeRfidDeviceRequest(request);
        if (authorized === null) {
            return errorResponse(
                'RFID_DEVICE_TOKEN belum dikonfigurasi.',
                503,
            );
        }
        if (!authorized) {
            return errorResponse('Token perangkat tidak valid.', 401);
        }

        const rawPayload = await request.text();
        if (rawPayload.length > 512) {
            return errorResponse('Data status perangkat terlalu besar.', 413);
        }

        let payload: unknown;
        try {
            payload = JSON.parse(rawPayload);
        } catch {
            return errorResponse('Data status perangkat tidak valid.', 400);
        }

        if (typeof payload !== 'object' || payload === null) {
            return errorResponse('Data status perangkat tidak valid.', 400);
        }
        const deviceId =
            'deviceId' in payload && typeof payload.deviceId === 'string'
                ? payload.deviceId
                : '';
        const state = 'state' in payload ? payload.state : undefined;
        const rawMessage =
            'message' in payload && typeof payload.message === 'string'
                ? payload.message
                : '';
        const message = rawMessage
            .replace(/[\u0000-\u001f\u007f]/g, ' ')
            .trim()
            .slice(0, 160);

        if (deviceId !== RFID_DEVICE_ID) {
            return errorResponse('Perangkat RFID tidak ditemukan.', 404);
        }
        if (!isRfidDeviceState(state) || !message) {
            return errorResponse(
                'Status atau pesan perangkat tidak valid.',
                422,
            );
        }

        const now = new Date();
        const event: RfidDeviceEvent = {
            id: randomUUID(),
            state,
            message,
            occurredAt: now,
        };
        const db = await getDb();
        await db
            .collection<RfidDeviceStatusDocument>(
                RFID_DEVICE_STATUS_COLLECTION,
            )
            .updateOne(
                { _id: RFID_DEVICE_ID },
                {
                    $set: {
                        state: event.state,
                        message: event.message,
                        lastSeenAt: now,
                        lastEventAt: now,
                    },
                    $push: {
                        events: {
                            $each: [event],
                            $position: 0,
                            $slice: 10,
                        },
                    },
                },
                { upsert: true },
            );

        return NextResponse.json(
            { ok: true },
            { headers: { 'Cache-Control': 'no-store' } },
        );
    } catch (error) {
        return reportManagementError('IoT RFID device status', error);
    }
}
