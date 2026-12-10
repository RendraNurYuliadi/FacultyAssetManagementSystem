import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    ensureAssetDataModel,
    listAssetDisplays,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { getDb } from '@/lib/server/db';
import {
    findEligibleRfidReturn,
    markRfidReturnAvailable,
    rollbackRfidReturnAvailability,
} from '@/lib/server/rfid-returns';
import type { ReturnDocument } from '@/lib/server/returns';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';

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
    actorId: ObjectId;
    scannedAt: Date;
};

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

function normalizeRfid(value: string) {
    return value.trim().replace(/\s/g, '').toUpperCase();
}

async function GETHandler(_request: Request) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const db = await getDb();
        await ensureAssetDataModel(db);
        const assets = await db
            .collection<AssetDocument>('assets')
            .find({})
            .sort({ code: 1 })
            .toArray();
        return NextResponse.json({
            assets: await listAssetDisplays(db, assets),
        });
    } catch (error) {
        return reportManagementError('RFID asset listing', error);
    }
}

async function POSTHandler(request: Request) {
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
            return errorResponse('Data perubahan status tidak valid.', 400);
        }
        const method =
            typeof payload === 'object' &&
            payload !== null &&
            'method' in payload
                ? payload.method
                : undefined;
        const assetId =
            typeof payload === 'object' &&
            payload !== null &&
            'assetId' in payload &&
            typeof payload.assetId === 'string'
                ? payload.assetId
                : '';
        const rfidCode =
            typeof payload === 'object' &&
            payload !== null &&
            'rfidCode' in payload &&
            typeof payload.rfidCode === 'string'
                ? payload.rfidCode
                : '';
        if (
            (method !== 'rfid' && method !== 'manual') ||
            (method === 'rfid' &&
                (!rfidCode.trim() || rfidCode.length > 200)) ||
            (method === 'manual' && !ObjectId.isValid(assetId))
        ) {
            return errorResponse('Lengkapi metode dan identitas aset.');
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const assetCollection = db.collection<AssetDocument>('assets');
        const assets = await assetCollection.find({}).toArray();
        const assetDisplays = await listAssetDisplays(db, assets);
        const selectedDisplay =
            method === 'rfid'
                ? assetDisplays.find(
                      (asset) =>
                          normalizeRfid(asset.rfidCode) ===
                          normalizeRfid(rfidCode),
                  )
                : assetDisplays.find((asset) => asset.id === assetId);
        if (!selectedDisplay) {
            return errorResponse(
                method === 'rfid'
                    ? 'Kode RFID tidak cocok dengan aset mana pun.'
                    : 'Aset tidak ditemukan.',
                404,
            );
        }
        if (method === 'rfid' && !selectedDisplay.rfidCode) {
            return errorResponse('Aset ini belum memiliki kode RFID.', 409);
        }

        const assetObjectId = new ObjectId(selectedDisplay.id);
        const asset = assets.find((item) =>
            item._id.equals(assetObjectId),
        );
        if (!asset) {
            return errorResponse('Data aset tidak ditemukan.', 404);
        }

        let nextStatus: 'Diproses Peminjam' | 'Dipinjam' | 'Tersedia';
        let returnRequest: ReturnDocument | null = null;
        if (asset.status === 'Diproses Peminjam') {
            if (method === 'manual') {
                await ensureBorrowingApprovalStatuses(
                    db.collection<BorrowingDocument>('borrowings'),
                );
                const approvedBorrowing = await db
                    .collection<BorrowingDocument>('borrowings')
                    .findOne({
                        approvalStatus: 'Disetujui',
                        assets: {
                            $elemMatch: { id: assetObjectId.toString() },
                        },
                    });
                if (!approvedBorrowing) {
                    return errorResponse(
                        'Aset belum terhubung dengan peminjaman yang disetujui.',
                        409,
                    );
                }
            }
            nextStatus = 'Dipinjam';
        } else if (
            method === 'rfid' &&
            asset.status === 'Diproses Pengembalian'
        ) {
            if (asset.condition !== 'Baik') {
                return errorResponse(
                    'Aset yang kondisinya rusak belum dapat ditandai tersedia.',
                    409,
                );
            }

            const eligibleReturn = await findEligibleRfidReturn(
                db,
                assetObjectId.toString(),
            );
            if ('error' in eligibleReturn) {
                return errorResponse(eligibleReturn.error, 409);
            }

            returnRequest = eligibleReturn.returnRequest;
            nextStatus = 'Tersedia';
        } else if (method === 'manual' && asset.status === 'Dipinjam') {
            nextStatus = 'Diproses Peminjam';
        } else {
            return errorResponse(
                asset.status === 'Dipinjam'
                    ? 'Untuk pengembalian, ajukan pengembalian dahulu. Aset hanya tersedia kembali setelah berstatus Diproses Pengembalian dan dipindai.'
                    : `RFID hanya dapat mengubah Diproses Peminjam menjadi Dipinjam atau Diproses Pengembalian menjadi Tersedia. Status aset saat ini: ${asset.status}.`,
                409,
            );
        }

        const now = new Date();
        const updateResult = await assetCollection.updateOne(
            {
                _id: asset._id,
                status: asset.status,
                ...(returnRequest ? { condition: 'Baik' } : {}),
            },
            { $set: { status: nextStatus, updatedAt: now } },
        );
        if (updateResult.modifiedCount !== 1) {
            return errorResponse(
                'Status aset berubah. Muat ulang data sebelum mencoba lagi.',
                409,
            );
        }

        const rollbackAssetStatus = async () => {
            const rollback = await assetCollection.updateOne(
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
                    'Status aset tidak dapat dipulihkan setelah pembaruan RFID gagal.',
                );
            }
        };
        if (returnRequest) {
            try {
                const markedAvailable = await markRfidReturnAvailable(
                    db,
                    returnRequest._id,
                    assetObjectId.toString(),
                    now,
                    new ObjectId(access.user.id),
                );
                if (!markedAvailable) {
                    await rollbackAssetStatus();
                    return errorResponse(
                        'Data pengembalian berubah. Muat ulang lalu pindai kembali.',
                        409,
                    );
                }
            } catch (error) {
                try {
                    await rollbackAssetStatus();
                } catch (rollbackError) {
                    throw new Error(
                        'Pembaruan pengembalian gagal dan status aset tidak dapat dipulihkan.',
                        { cause: new AggregateError([error, rollbackError]) },
                    );
                }
                throw error;
            }
        }

        try {
            await db.collection<RfidScanDocument>('rfid_scans').insertOne({
                _id: new ObjectId(),
                assetId: assetObjectId.toString(),
                assetCode: selectedDisplay.code,
                assetName: selectedDisplay.name,
                rfidCode:
                    method === 'rfid'
                        ? selectedDisplay.rfidCode
                        : '',
                method,
                previousStatus: asset.status,
                newStatus: nextStatus,
                actorId: new ObjectId(access.user.id),
                scannedAt: now,
            });
        } catch (error) {
            const rollbackErrors: unknown[] = [];
            try {
                if (returnRequest) {
                    await rollbackRfidReturnAvailability(
                        db,
                        returnRequest._id,
                        assetObjectId.toString(),
                        now,
                        true,
                    );
                }
            } catch (rollbackError) {
                rollbackErrors.push(rollbackError);
            }
            try {
                await rollbackAssetStatus();
            } catch (rollbackError) {
                rollbackErrors.push(rollbackError);
            }
            if (rollbackErrors.length) {
                throw new Error(
                    'Riwayat RFID gagal disimpan dan perubahan status tidak dapat dipulihkan sepenuhnya.',
                    { cause: new AggregateError([error, ...rollbackErrors]) },
                );
            }
            throw error;
        }

        return NextResponse.json({
            asset: {
                id: assetObjectId.toString(),
                code: selectedDisplay.code,
                name: selectedDisplay.name,
                previousStatus: asset.status,
                status: nextStatus,
                method,
            },
        });
    } catch (error) {
        return reportManagementError('RFID asset status update', error);
    }
}
export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
