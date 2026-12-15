import 'server-only';
import { ObjectId, type Db } from 'mongodb';
import type { AssetCondition } from './assets';
import type { BorrowingAssetSnapshot } from './borrowings';
import { safeExternalImageUrls } from './image-url';

export type ReturnAssetSnapshot = BorrowingAssetSnapshot & {
    inspectionCondition?: AssetCondition;
    inspectionNotes?: string;
    inspectedAt?: Date | string;
    inspectedBy?: ObjectId;
    qrProcessedAt?: Date | string;
    qrProcessedBy?: ObjectId;
    availableAt?: Date | string;
    availableBy?: ObjectId;
    availabilityMethod?: 'qr';
};

export type ReturnDocument = {
    _id: ObjectId;
    code: string;
    borrowingId: ObjectId;
    borrowingCode: string;
    userId: ObjectId;
    borrower: string;
    identity: string;
    assets: ReturnAssetSnapshot[];
    photos: string[];
    imageUrls?: string[];
    returnDate: string;
    notes: string;
    submittedAt: Date;
    updatedAt?: Date;
};

export type OngoingBorrowingReturn = {
    id: string;
    code: string;
    borrower: string;
    identity: string;
    borrowerType: string;
    borrowerPhoto: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    address: string;
    organization: string;
    borrowingCategory: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    usageLocation: string;
    participantCount: string;
    activityName: string;
    activityPosition: string;
    responsiblePerson: string;
    responsiblePhone: string;
    assets: BorrowingAssetSnapshot[];
};

export async function getQrProcessedReturnAssetKeys(
    db: Db,
    borrowingIds: ObjectId[],
) {
    if (!borrowingIds.length) return new Set<string>();

    const returnRequests = await db
        .collection<ReturnDocument>('returns')
        .find(
            { borrowingId: { $in: borrowingIds } },
            { projection: { borrowingId: 1, assets: 1 } },
        )
        .toArray();
    const processedAssetKeys = new Set<string>();

    for (const returnRequest of returnRequests) {
        for (const asset of returnRequest.assets ?? []) {
            if (!asset.id || (!asset.qrProcessedAt && !asset.availableAt)) {
                continue;
            }
            processedAssetKeys.add(
                `${returnRequest.borrowingId.toString()}:${asset.id}`,
            );
        }
    }

    return processedAssetKeys;
}

let returnDataModelMigration: Promise<void> | null = null;

export async function ensureReturnDataModel(db: Db) {
    if (!returnDataModelMigration) {
        returnDataModelMigration = db
            .collection('returns')
            .updateMany(
                { status: { $exists: true } },
                { $unset: { status: '' } },
            )
            .then(() => undefined)
            .catch((error: unknown) => {
                returnDataModelMigration = null;
                throw error;
            });
    }

    await returnDataModelMigration;
}

function dateOnly(value: Date | string | undefined) {
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    if (typeof value === 'string') return value.slice(0, 10);
    return '';
}

export function displayReturn(returnRequest: ReturnDocument) {
    const uploadedPhotos = Array.isArray(returnRequest.photos)
        ? returnRequest.photos.slice(0, 10)
        : [];
    const imageUrls = safeExternalImageUrls(returnRequest.imageUrls, 10);
    return {
        id: returnRequest._id.toString(),
        code: returnRequest.code,
        borrowingId: returnRequest.borrowingId.toString(),
        borrowingCode: returnRequest.borrowingCode,
        borrower: returnRequest.borrower,
        identity: returnRequest.identity,
        assets: (Array.isArray(returnRequest.assets)
            ? returnRequest.assets
            : []
        ).map((asset) => ({
            ...asset,
            inspectedAt: dateOnly(asset.inspectedAt),
            inspectedBy:
                asset.inspectedBy instanceof ObjectId
                    ? asset.inspectedBy.toString()
                    : '',
            qrProcessedAt: dateOnly(asset.qrProcessedAt),
            qrProcessedBy:
                asset.qrProcessedBy instanceof ObjectId
                    ? asset.qrProcessedBy.toString()
                    : '',
            availableAt: dateOnly(asset.availableAt),
            availableBy:
                asset.availableBy instanceof ObjectId
                    ? asset.availableBy.toString()
                    : '',
        })),
        photos: uploadedPhotos.length > 0 ? uploadedPhotos : imageUrls,
        uploadedPhotos,
        imageUrls,
        returnDate: returnRequest.returnDate,
        notes: returnRequest.notes,
        submittedAt: dateOnly(returnRequest.submittedAt),
    };
}
