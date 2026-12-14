import 'server-only';
import { ObjectId, type Db } from 'mongodb';
import {
    ensureReturnDataModel,
    type ReturnDocument,
} from './returns';
import type { AssetCondition } from './assets';

export async function markQrReturnProcessed(
    db: Db,
    returnId: ObjectId,
    assetId: string,
    condition: AssetCondition,
    now: Date,
    processedBy: ObjectId,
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
                                qrProcessedAt: { $exists: false },
                                inspectedAt: {
                                    $exists: true,
                                    $nin: [null, ''],
                                },
                                inspectionCondition: condition,
                            },
                    },
                },
                    {
                        $set: {
                            'assets.$.qrProcessedAt': now,
                            'assets.$.qrProcessedBy': processedBy,
                            ...(condition === 'Baik'
                                ? {
                                      'assets.$.availableAt': now,
                                      'assets.$.availableBy': processedBy,
                                      'assets.$.availabilityMethod': 'qr',
                                  }
                                : {}),
                            updatedAt: now,
                        },
                },
                );
            return result.modifiedCount === 1;
    } catch (error) {
            try {
                await rollbackQrReturnProcessed(
                    db,
                    returnId,
                    assetId,
                    now,
                    processedBy,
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

export async function rollbackQrReturnProcessed(
    db: Db,
    returnId: ObjectId,
    assetId: string,
    now: Date,
    processedBy: ObjectId,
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
                        qrProcessedAt: now,
                        qrProcessedBy: processedBy,
                    },
                },
            },
            {
                $unset: {
                    'assets.$.qrProcessedAt': '',
                    'assets.$.qrProcessedBy': '',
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

export async function markReturnAssetAvailable(
    db: Db,
    sourceReturnAssetKey: string,
    now: Date,
    availableBy: ObjectId,
) {
    const [returnId, assetId] = sourceReturnAssetKey.split(':');
    if (!ObjectId.isValid(returnId) || !ObjectId.isValid(assetId)) {
        return false;
    }

    const result = await db
        .collection<ReturnDocument>('returns')
        .updateOne(
            {
                _id: new ObjectId(returnId),
                assets: {
                    $elemMatch: {
                        id: assetId,
                        qrProcessedAt: { $exists: true, $nin: [null, ''] },
                        availableAt: { $in: [null, ''] },
                    },
                },
            },
            {
                $set: {
                    'assets.$.availableAt': now,
                    'assets.$.availableBy': availableBy,
                    'assets.$.availabilityMethod': 'qr',
                    updatedAt: now,
                },
            },
        );
    return result.modifiedCount === 1;
}

export async function rollbackReturnAssetAvailable(
    db: Db,
    sourceReturnAssetKey: string,
    now: Date,
    availableBy: ObjectId,
) {
    const [returnId, assetId] = sourceReturnAssetKey.split(':');
    if (!ObjectId.isValid(returnId) || !ObjectId.isValid(assetId)) {
        return false;
    }

    const result = await db
        .collection<ReturnDocument>('returns')
        .updateOne(
            {
                _id: new ObjectId(returnId),
                assets: {
                    $elemMatch: {
                        id: assetId,
                        availableAt: now,
                        availableBy,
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
    return result.modifiedCount === 1;
}
