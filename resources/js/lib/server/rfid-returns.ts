import 'server-only';
import { ObjectId, type Db } from 'mongodb';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from './returns';

type EligibleReturnResult =
    | { returnRequest: ReturnDocument }
    | { error: string };

export async function findEligibleRfidReturn(
    db: Db,
    assetId: string,
): Promise<EligibleReturnResult> {
    await ensureReturnDataModel(db);

    const matches = await db
        .collection<ReturnDocument>('returns')
        .find({
            assets: {
                $elemMatch: {
                    id: assetId,
                    availableAt: { $exists: false },
                    inspectedAt: { $exists: true, $nin: [null, ''] },
                    inspectionCondition: 'Baik',
                },
            },
        })
        .limit(2)
        .toArray();

    if (matches.length === 0) {
        return {
            error:
                'Periksa kondisi aset terlebih dahulu dan pastikan kondisinya Baik sebelum memindai RFID.',
        };
    }
    if (matches.length > 1) {
        return {
            error:
                'Aset terhubung ke lebih dari satu pengembalian yang belum selesai. Periksa data pengembalian.',
        };
    }

    return { returnRequest: matches[0] };
}

export async function markRfidReturnAvailable(
    db: Db,
    returnId: ObjectId,
    assetId: string,
    now: Date,
    availableBy?: ObjectId,
    method: 'rfid' | 'qr' = 'rfid',
) {
    try {
        const result = await db
            .collection<ReturnDocument>('returns')
            .updateOne(
                {
                    _id: returnId,
                    assets: {
                        $elemMatch: {
                            id: assetId,
                            availableAt: { $exists: false },
                            inspectedAt: { $exists: true, $nin: [null, ''] },
                            inspectionCondition: 'Baik',
                        },
                    },
                },
                {
                    $set: {
                        'assets.$.availableAt': now,
                        'assets.$.availabilityMethod': method,
                        ...(availableBy
                            ? { 'assets.$.availableBy': availableBy }
                            : {}),
                        updatedAt: now,
                    },
                },
            );
        return result.modifiedCount === 1;
    } catch (error) {
        try {
            await rollbackRfidReturnAvailability(
                db,
                returnId,
                assetId,
                now,
                false,
            );
        } catch (rollbackError) {
            throw new Error(
                'Pembaruan pengembalian gagal dan data tidak dapat dipulihkan.',
                { cause: new AggregateError([error, rollbackError]) },
            );
        }
        throw error;
    }
}

export async function rollbackRfidReturnAvailability(
    db: Db,
    returnId: ObjectId,
    assetId: string,
    now: Date,
    requireMatch: boolean,
    method: 'rfid' | 'qr' = 'rfid',
) {
    const result = await db
        .collection<ReturnDocument>('returns')
        .updateOne(
            {
                _id: returnId,
                assets: {
                    $elemMatch: {
                        id: assetId,
                        availableAt: now,
                        availabilityMethod: method,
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
    if (requireMatch && result.modifiedCount !== 1) {
        throw new Error(
            'Data pengembalian tidak dapat dipulihkan setelah pembaruan RFID gagal.',
        );
    }
}
