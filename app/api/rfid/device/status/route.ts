import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';
import {
    RFID_DEVICE_ID,
    RFID_DEVICE_STATUS_COLLECTION,
    type RfidDeviceStatusDocument,
} from '@/lib/server/rfid-device-control';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const db = await getDb();
        const device = await db
            .collection<RfidDeviceStatusDocument>(
                RFID_DEVICE_STATUS_COLLECTION,
            )
            .findOne({ _id: RFID_DEVICE_ID });
        const now = new Date();
        const online =
            device !== null &&
            now.getTime() - device.lastSeenAt.getTime() <= 30000;
        const eventIsRecent =
            device !== null &&
            now.getTime() - device.lastEventAt.getTime() <= 15000;

        return NextResponse.json(
            {
                online,
                state: !online
                    ? 'offline'
                    : eventIsRecent
                      ? device.state
                      : 'ready',
                message: !online
                    ? device
                        ? 'Sinyal ESP terputus. Periksa daya dan Wi-Fi.'
                        : 'Belum ada sinyal dari ESP.'
                    : eventIsRecent
                      ? device.message
                      : 'ESP online, menunggu kartu.',
                lastSeenAt: device?.lastSeenAt.toISOString() ?? null,
                events:
                    device?.events.slice(0, 5).map((event) => ({
                        ...event,
                        occurredAt: event.occurredAt.toISOString(),
                    })) ?? [],
            },
            { headers: { 'Cache-Control': 'no-store' } },
        );
    } catch (error) {
        return reportManagementError('RFID device status', error);
    }
}
