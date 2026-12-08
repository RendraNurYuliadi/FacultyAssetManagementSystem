import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { reportManagementError } from '@/lib/server/management';
import {
    authorizeRfidDeviceRequest,
    RFID_DEVICE_COMMANDS_COLLECTION,
    RFID_DEVICE_ID,
    RFID_DEVICE_STATUS_COLLECTION,
    type RfidDeviceCommand,
    type RfidDeviceStatusDocument,
} from '@/lib/server/rfid-device-control';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    try {
        const authorized = authorizeRfidDeviceRequest(request);
        if (authorized === null) {
            return NextResponse.json(
                { message: 'RFID_DEVICE_TOKEN belum dikonfigurasi.' },
                { status: 503, headers: { 'Cache-Control': 'no-store' } },
            );
        }
        if (!authorized) {
            return NextResponse.json(
                { message: 'Token perangkat tidak valid.' },
                { status: 401, headers: { 'Cache-Control': 'no-store' } },
            );
        }

        const deviceId = new URL(request.url).searchParams.get('deviceId');
        if (deviceId !== RFID_DEVICE_ID) {
            return NextResponse.json(
                { message: 'Perangkat RFID tidak ditemukan.' },
                { status: 404, headers: { 'Cache-Control': 'no-store' } },
            );
        }

        const db = await getDb();
        const statusCollection = db.collection<RfidDeviceStatusDocument>(
            RFID_DEVICE_STATUS_COLLECTION,
        );
        await statusCollection.updateOne(
            { _id: RFID_DEVICE_ID },
            {
                $set: { lastSeenAt: new Date() },
                $setOnInsert: {
                    state: 'ready',
                    message: 'ESP online, menunggu kartu.',
                    lastEventAt: new Date(),
                    events: [],
                },
            },
            { upsert: true },
        );

        const commands = db.collection<RfidDeviceCommand>(
            RFID_DEVICE_COMMANDS_COLLECTION,
        );
        const now = new Date();
        await commands.deleteOne({
            _id: RFID_DEVICE_ID,
            expiresAt: { $lte: now },
        });
        const command = await commands.findOneAndDelete(
            {
                _id: RFID_DEVICE_ID,
                command: 'restart',
                expiresAt: { $gt: now },
            },
            { includeResultMetadata: false },
        );

        return NextResponse.json(
            { command: command?.command ?? null },
            { headers: { 'Cache-Control': 'no-store' } },
        );
    } catch (error) {
        return reportManagementError('IoT RFID device command', error);
    }
}
