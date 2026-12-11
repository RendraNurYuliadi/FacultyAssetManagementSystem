import 'server-only';
import { ObjectId, type Db } from 'mongodb';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from './returns';

export async function markQrReturnAvailable(
    db: Db,
    returnId: ObjectId,
    assetId: string,
    now: Date,
    availableBy?: ObjectId,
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
                        'assets.$.availabilityMethod': 'qr',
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
            await rollbackQrReturnAvailability(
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

export async function rollbackQrReturnAvailability(
    db: Db,
    returnId: ObjectId,
    assetId: string,
    now: Date,
    requireMatch: boolean,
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
                        availabilityMethod: 'qr',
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
            'Data pengembalian tidak dapat dipulihkan setelah pembaruan QR gagal.',
        );
    }
}
