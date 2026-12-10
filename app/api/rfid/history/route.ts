import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';
import { getDb } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RfidScanDocument = {
    _id: ObjectId;
    assetId: string;
    assetCode: string;
    assetName: string;
    rfidCode: string;
    method: 'rfid' | 'manual' | 'qr';
    previousStatus: string;
    newStatus: string;
    actorId: ObjectId | null;
    actorType?: 'device';
    scannedAt: Date;
};

async function GETHandler(_request: Request) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const db = await getDb();
        const scans = await db
            .collection<RfidScanDocument>('rfid_scans')
            .find({})
            .sort({ scannedAt: -1 })
            .limit(100)
            .toArray();
        return NextResponse.json({
            scans: scans.map((scan) => ({
                id: scan._id.toString(),
                assetId: scan.assetId,
                assetCode: scan.assetCode,
                assetName: scan.assetName,
                rfidCode: scan.rfidCode,
                method: scan.method,
                previousStatus: scan.previousStatus,
                newStatus: scan.newStatus,
                actorId: scan.actorId?.toString() ?? 'device',
                actorType: scan.actorType ?? 'user',
                scannedAt: scan.scannedAt.toISOString(),
            })),
        });
    } catch (error) {
        return reportManagementError('RFID scan history', error);
    }
}
export const GET = withActivity(GETHandler);
