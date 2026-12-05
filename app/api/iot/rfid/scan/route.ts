import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    ensureAssetDataModel,
    listAssetDisplays,
    type AssetDocument,
} from '@/lib/server/assets';
import { getDb } from '@/lib/server/db';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RfidScanDocument = {
    _id: ObjectId;
    assetId: string;
    assetCode: string;
    assetName: string;
    rfidCode: string;
    method: 'rfid';
    previousStatus: string;
    newStatus: string;
    actorId: null;
    actorType: 'device';
    scannedAt: Date;
};

function errorResponse(message: string, status: number) {
    return NextResponse.json(
        { message },
        { status, headers: { 'Cache-Control': 'no-store' } },
    );
}

function normalizeRfid(value: string) {
    return value.trim().replace(/\s/g, '').toUpperCase();
}

function isAuthorized(request: Request) {
    const expectedToken = process.env.RFID_DEVICE_TOKEN;
    if (!expectedToken || expectedToken.length < 32) return null;

    const authorization = request.headers.get('authorization') ?? '';
    const match = /^Bearer ([\x21-\x7e]+)$/.exec(authorization);
    if (!match) return false;

    const supplied = Buffer.from(match[1], 'utf8');
    const expected = Buffer.from(expectedToken, 'utf8');
    return (
        supplied.length === expected.length &&
        timingSafeEqual(supplied, expected)
    );
}

export async function POST(request: Request) {
    try {
        const authorized = isAuthorized(request);
        if (authorized === null) {
            return errorResponse(
                'RFID_DEVICE_TOKEN belum dikonfigurasi dengan benar di server.',
                503,
            );
        }
        if (!authorized) {
            return errorResponse('Token perangkat tidak valid.', 401);
        }

        const rawPayload = await request.text();
        if (rawPayload.length > 512) {
            return errorResponse('Data pemindaian terlalu besar.', 413);
        }

        let payload: unknown;
        try {
            payload = JSON.parse(rawPayload);
        } catch {
            return errorResponse('Data pemindaian tidak valid.', 400);
        }

        const rfidCode =
            typeof payload === 'object' &&
            payload !== null &&
            'rfidCode' in payload &&
            typeof payload.rfidCode === 'string'
                ? payload.rfidCode.trim()
                : '';
        if (!rfidCode || rfidCode.length > 100) {
            return errorResponse('Kode RFID kosong atau tidak valid.', 422);
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const assets = await db
            .collection<AssetDocument>('assets')
            .find({})
            .toArray();
        const displays = await listAssetDisplays(db, assets);
        const matches = displays.filter(
            (asset) => normalizeRfid(asset.rfidCode) === normalizeRfid(rfidCode),
        );
        if (matches.length === 0) {
            return errorResponse('Kode RFID tidak terdaftar pada aset.', 404);
        }
        if (matches.length > 1) {
            return errorResponse(
                'Kode RFID terhubung ke lebih dari satu aset. Periksa data aset.',
                409,
            );
        }

        const selected = matches[0];
        const asset = assets.find(
            (item) => item._id.toString() === selected.id,
        );
        if (!asset) {
            return errorResponse('Data aset tidak ditemukan.', 404);
        }

        let nextStatus: 'Dipinjam' | 'Tersedia';
        if (asset.status === 'Tersedia') {
            nextStatus = 'Dipinjam';
        } else if (asset.status === 'Dipinjam') {
            nextStatus = 'Tersedia';
        } else {
            return errorResponse(
                `Status ${asset.status} tidak dapat di-toggle. Hanya aset Tersedia atau Dipinjam yang didukung.`,
                409,
            );
        }

        const now = new Date();
        const updateResult = await db
            .collection<AssetDocument>('assets')
            .updateOne(
                { _id: asset._id, status: asset.status },
                { $set: { status: nextStatus, updatedAt: now } },
            );
        if (updateResult.modifiedCount !== 1) {
            return errorResponse(
                'Status aset berubah bersamaan. Pindai kembali setelah memeriksa status.',
                409,
            );
        }

        try {
            await db.collection<RfidScanDocument>('rfid_scans').insertOne({
                _id: new ObjectId(),
                assetId: selected.id,
                assetCode: selected.code,
                assetName: selected.name,
                rfidCode: selected.rfidCode,
                method: 'rfid',
                previousStatus: asset.status,
                newStatus: nextStatus,
                actorId: null,
                actorType: 'device',
                scannedAt: now,
            });
        } catch (error) {
            const rollback = await db
                .collection<AssetDocument>('assets')
                .updateOne(
                    {
                        _id: asset._id,
                        status: nextStatus,
                        updatedAt: now,
                    },
                    {
                        $set: {
                            status: asset.status,
                            updatedAt: new Date(),
                        },
                    },
                );
            if (rollback.modifiedCount !== 1) {
                throw new Error(
                    'Riwayat RFID gagal disimpan dan status aset tidak dapat dipulihkan.',
                    { cause: error },
                );
            }
            throw error;
        }

        return NextResponse.json(
            {
                asset: {
                    id: selected.id,
                    code: selected.code,
                    name: selected.name,
                    rfidCode: selected.rfidCode,
                    previousStatus: asset.status,
                    status: nextStatus,
                },
            },
            { headers: { 'Cache-Control': 'no-store' } },
        );
    } catch (error) {
        return reportManagementError('IoT RFID scan', error);
    }
}
