import { withActivity } from '@/lib/server/activity';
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
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from '@/lib/server/returns';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };
type RfidScanDocument = {
    _id: ObjectId;
    assetId: string;
    assetCode: string;
    assetName: string;
    rfidCode: string;
    method: 'manual';
    previousStatus: string;
    newStatus: string;
    actorId: ObjectId;
    scannedAt: Date;
};

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

async function POSTHandler(request: Request, { params }: RouteContext) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (
            !ObjectId.isValid(id) ||
            !ObjectId.isValid(access.user.id)
        ) {
            return errorResponse('Data pengembalian tidak valid.', 400);
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return errorResponse('Data pengembalian aset tidak valid.', 400);
        }

        const assetId =
            typeof payload === 'object' &&
            payload !== null &&
            'assetId' in payload &&
            typeof payload.assetId === 'string'
                ? payload.assetId
                : '';
        const method =
            typeof payload === 'object' &&
            payload !== null &&
            'method' in payload
                ? payload.method
                : undefined;
        if (
            !ObjectId.isValid(assetId) ||
            method !== 'manual'
        ) {
            return errorResponse(
                'Pelepasan pengembalian hanya dapat dilakukan melalui perubahan manual.',
            );
        }

        const db = await getDb();
        await Promise.all([
            ensureAssetDataModel(db),
            ensureReturnDataModel(db),
        ]);
        const returnId = new ObjectId(id);
        const assetObjectId = new ObjectId(assetId);
        const returnCollection =
            db.collection<ReturnDocument>('returns');
        const returnRequest = await returnCollection.findOne({
            _id: returnId,
        });
        if (!returnRequest) {
            return errorResponse('Data pengembalian tidak ditemukan.', 404);
        }

        const returnedAsset = returnRequest.assets.find(
            (asset) => asset.id === assetId,
        );
        if (!returnedAsset) {
            return errorResponse(
                'Aset tersebut tidak tercatat pada pengembalian ini.',
                404,
            );
        }
        if (returnedAsset.availableAt) {
            return errorResponse(
                'Aset ini sudah ditandai tersedia sebelumnya.',
                409,
            );
        }
        if (!returnedAsset.inspectedAt) {
            return errorResponse(
                'Periksa kondisi aset sebelum menandainya tersedia.',
                409,
            );
        }
        if (returnedAsset.inspectionCondition !== 'Baik') {
            return errorResponse(
                'Aset yang kondisinya rusak belum dapat ditandai tersedia. Perbaiki dan periksa kembali kondisinya.',
                409,
            );
        }

        const assets = db.collection<AssetDocument>('assets');
        const asset = await assets.findOne({ _id: assetObjectId });
        if (!asset) {
            return errorResponse('Data aset tidak ditemukan.', 404);
        }
        if (asset.status !== 'Diproses Pengembalian') {
            return errorResponse(
                'Status aset berubah. Muat ulang data sebelum melanjutkan.',
                409,
            );
        }

        const now = new Date();
        const assetUpdate = await assets.updateOne(
            {
                _id: assetObjectId,
                status: 'Diproses Pengembalian',
                condition: 'Baik',
            },
            { $set: { status: 'Tersedia', updatedAt: now } },
        );
        if (assetUpdate.modifiedCount !== 1) {
            return errorResponse(
                'Status aset berubah. Muat ulang data sebelum melanjutkan.',
                409,
            );
        }

        const rollbackAssetStatus = async () => {
            const rollback = await assets.updateOne(
                {
                    _id: assetObjectId,
                    status: 'Tersedia',
                    updatedAt: now,
                },
                {
                    $set: {
                        status: 'Diproses Pengembalian',
                        updatedAt: new Date(),
                    },
                },
            );
            if (rollback.modifiedCount !== 1) {
                throw new Error(
                    'Status aset tidak dapat dipulihkan setelah pelepasan gagal.',
                );
            }
        };

        let returnUpdate;
        try {
            returnUpdate = await returnCollection.updateOne(
                {
                    _id: returnId,
                    assets: {
                        $elemMatch: {
                            id: assetId,
                            availableAt: { $exists: false },
                            inspectedAt: { $exists: true },
                            inspectionCondition: 'Baik',
                        },
                    },
                },
                {
                    $set: {
                        'assets.$.availableAt': now,
                        'assets.$.availableBy': new ObjectId(access.user.id),
                        'assets.$.availabilityMethod': method,
                        updatedAt: now,
                    },
                },
            );
        } catch (error) {
            await rollbackAssetStatus();
            throw error;
        }

        if (returnUpdate.modifiedCount !== 1) {
            await rollbackAssetStatus();
            return errorResponse(
                'Data pengembalian berubah. Muat ulang lalu coba lagi.',
                409,
            );
        }

        try {
            await db.collection<RfidScanDocument>('rfid_scans').insertOne({
                _id: new ObjectId(),
                assetId,
                assetCode: returnedAsset.code,
                assetName: returnedAsset.name,
                rfidCode: '',
                method,
                previousStatus: 'Diproses Pengembalian',
                newStatus: 'Tersedia',
                actorId: new ObjectId(access.user.id),
                scannedAt: now,
            });
        } catch (error) {
            const returnRollback = await returnCollection.updateOne(
                {
                    _id: returnId,
                    assets: {
                        $elemMatch: {
                            id: assetId,
                            availableAt: now,
                        },
                    },
                },
                {
                    $unset: {
                        'assets.$.availableAt': '',
                        'assets.$.availableBy': '',
                        'assets.$.availabilityMethod': '',
                    },
                    $set: { updatedAt: new Date() },
                },
            );
            if (returnRollback.modifiedCount !== 1) {
                throw new Error(
                    'Riwayat RFID gagal disimpan dan data pengembalian tidak dapat dipulihkan.',
                    { cause: error },
                );
            }
            await rollbackAssetStatus();
            throw error;
        }

        return NextResponse.json({ released: true, method });
    } catch (error) {
        return reportManagementError('return asset release', error);
    }
}
export const POST = withActivity(POSTHandler);
