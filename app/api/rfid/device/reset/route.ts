import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';
import {
    isRfidDeviceTokenConfigured,
    RFID_DEVICE_COMMANDS_COLLECTION,
    RFID_DEVICE_ID,
    type RfidDeviceCommand,
} from '@/lib/server/rfid-device-control';
import { withActivity } from '@/lib/server/activity';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function POSTHandler() {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;
        if (!isRfidDeviceTokenConfigured()) {
            return NextResponse.json(
                {
                    message:
                        'Kontrol perangkat belum siap: RFID_DEVICE_TOKEN belum dikonfigurasi.',
                },
                { status: 503 },
            );
        }

        const now = new Date();
        const command: RfidDeviceCommand = {
            _id: RFID_DEVICE_ID,
            command: 'restart',
            commandId: randomUUID(),
            requestedAt: now,
            expiresAt: new Date(now.getTime() + 5 * 60 * 1000),
            requestedBy: access.user.id,
        };
        const db = await getDb();
        await db
            .collection<RfidDeviceCommand>(
                RFID_DEVICE_COMMANDS_COLLECTION,
            )
            .replaceOne({ _id: RFID_DEVICE_ID }, command, { upsert: true });

        return NextResponse.json(
            {
                message:
                    'Perintah restart masuk antrean. Jika ESP online, perintah diterima dalam sekitar 10 detik. Perintah kedaluwarsa setelah 5 menit.',
            },
            { status: 202, headers: { 'Cache-Control': 'no-store' } },
        );
    } catch (error) {
        return reportManagementError('RFID device restart', error);
    }
}

export const POST = withActivity(POSTHandler);
