import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/auth';
import {
    displayAsset,
    type AssetDocument,
} from '@/lib/server/assets';
import {
    isManagementImageUrl,
    reportManagementError,
} from '@/lib/server/management';
import {
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import {
    displayManagedUser,
    type ManagedUserDocument,
} from '@/lib/server/user-management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type CatalogItemDocument = {
    _id: ObjectId;
    name: string;
    locationId: string;
    images: string[];
    code?: string;
    category?: string;
    brand?: string;
    model?: string;
    specification?: string;
    unit?: string;
    responsiblePerson?: string;
    status?: string;
    description?: string;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};

type CatalogRoomDocument = {
    _id: ObjectId;
    name: string;
    locationId: string;
    images: string[];
    code?: string;
    type?: string;
    floor?: string;
    roomNumber?: string;
    capacity?: number;
    area?: number;
    responsiblePerson?: string;
    facilities?: string[];
    description?: string;
    createdAt?: Date | string;
    updatedAt?: Date | string;
};

type CatalogLocationDocument = {
    _id: ObjectId;
    code?: string;
    name?: string;
    type?: string;
    address?: string;
    area?: string;
    responsible?: string;
    phone?: string;
    description?: string;
    images?: string[];
    createdAt?: Date | string;
    updatedAt?: Date | string;
};

type AssetBorrowingProgress = {
    code: string;
    approvalStatus: string;
    borrower: string;
    borrowerPhoto: string;
    borrowerType: string;
    identity: string;
    submittedAt: string;
    borrowDate: string;
    startTime: string;
    returnDate: string;
    endTime: string;
};

function safeImages(value: unknown, collection: 'items' | 'rooms' | 'locations') {
    return Array.isArray(value)
        ? value.filter(
              (image): image is string =>
                  isManagementImageUrl(image, collection),
          )
        : [];
}

function dateOnly(value: Date | string | undefined) {
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    if (typeof value === 'string') return value.slice(0, 10);
    return '';
}

function itemDetails(item: CatalogItemDocument) {
    return {
        kind: 'Barang' as const,
        locationId: item.locationId ?? '',
        code: item.code ?? '',
        name: item.name ?? '',
        type: item.category ?? '',
        brand: item.brand ?? '',
        model: item.model ?? '',
        specification: item.specification ?? '',
        unit: item.unit ?? '',
        responsiblePerson: item.responsiblePerson ?? '',
        status: item.status ?? '',
        description: item.description ?? '',
        createdAt: dateOnly(item.createdAt),
        updatedAt: dateOnly(item.updatedAt),
        images: safeImages(item.images, 'items'),
    };
}

function roomDetails(room: CatalogRoomDocument) {
    return {
        kind: 'Ruangan' as const,
        locationId: room.locationId ?? '',
        code: room.code ?? '',
        name: room.name ?? '',
        type: room.type ?? '',
        floor: room.floor ?? '',
        roomNumber: room.roomNumber ?? '',
        capacity: room.capacity ?? 0,
        area: room.area ?? 0,
        responsiblePerson: room.responsiblePerson ?? '',
        facilities: Array.isArray(room.facilities) ? room.facilities : [],
        description: room.description ?? '',
        createdAt: dateOnly(room.createdAt),
        updatedAt: dateOnly(room.updatedAt),
        images: safeImages(room.images, 'rooms'),
    };
}

async function GETHandler(_request: Request) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        const db = await getDb();
        const [assets, items, rooms, locations] = await Promise.all([
            db
                .collection<AssetDocument>('assets')
                .find({})
                .sort({ createdAt: -1 })
                .toArray(),
            db.collection<CatalogItemDocument>('items').find({}).toArray(),
            db.collection<CatalogRoomDocument>('rooms').find({}).toArray(),
            db
                .collection<CatalogLocationDocument>('locations')
                .find({})
                .toArray(),
        ]);
        const itemById = new Map(
            items.map((item) => [item._id.toString(), item]),
        );
        const roomById = new Map(
            rooms.map((room) => [room._id.toString(), room]),
        );
        const locationById = new Map(
            locations.map((location) => [location._id.toString(), location]),
        );
        const assetsWithBorrowingProgress = assets.filter((asset) =>
            [
                'Diproses Peminjam',
                'Dipinjam',
                'Diproses Pengembalian',
            ].includes(asset.status),
        );
        const borrowingByAssetId = new Map<string, BorrowingDocument>();

        if (assetsWithBorrowingProgress.length) {
            const borrowings =
                db.collection<BorrowingDocument>('borrowings');
            await ensureBorrowingApprovalStatuses(borrowings);
            const assetIds = assetsWithBorrowingProgress.map((asset) =>
                asset._id.toString(),
            );
            const activeBorrowings = await borrowings
                .find(
                    {
                        approvalStatus: {
                            $in: ['Menunggu Persetujuan', 'Disetujui'],
                        },
                        'assets.id': { $in: assetIds },
                    },
                    {
                        projection: {
                            code: 1,
                            approvalStatus: 1,
                            userId: 1,
                            borrower: 1,
                            borrowerType: 1,
                            identity: 1,
                            submittedAt: 1,
                            borrowDate: 1,
                            startTime: 1,
                            returnDate: 1,
                            endTime: 1,
                            assets: 1,
                            documents: 1,
                        },
                    },
                )
                .sort({ createdAt: -1 })
                .toArray();
            const assetsById = new Map(
                assetsWithBorrowingProgress.map((asset) => [
                    asset._id.toString(),
                    asset,
                ]),
            );

            for (const borrowing of activeBorrowings) {
                for (const borrowingAsset of borrowing.assets ?? []) {
                    const asset = assetsById.get(borrowingAsset.id);
                    if (
                        !asset ||
                        borrowingByAssetId.has(asset._id.toString())
                    ) {
                        continue;
                    }

                    const expectedApprovalStatus =
                        asset.status === 'Diproses Peminjam'
                            ? 'Menunggu Persetujuan'
                            : 'Disetujui';
                    if (
                        borrowing.approvalStatus !== expectedApprovalStatus
                    ) {
                        continue;
                    }

                    borrowingByAssetId.set(
                        asset._id.toString(),
                        borrowing,
                    );
                }
            }
        }
        const borrowerIds = Array.from(
            new Set(
                Array.from(borrowingByAssetId.values()).map((borrowing) =>
                    borrowing.userId.toString(),
                ),
            ),
        )
            .filter(ObjectId.isValid)
            .map((id) => new ObjectId(id));
        const borrowerProfiles = borrowerIds.length
            ? await db
                  .collection<ManagedUserDocument>('users')
                  .find(
                      { _id: { $in: borrowerIds } },
                      {
                          projection: {
                              _id: 1,
                              name: 1,
                              email: 1,
                              role: 1,
                              borrower_type: 1,
                              identity_number: 1,
                              avatar: 1,
                              imageUrls: 1,
                              hasAvatar: 1,
                          },
                      },
                  )
                  .toArray()
            : [];
        const borrowerProfilesById = new Map(
            borrowerProfiles.map((profile) => [
                profile._id.toString(),
                displayManagedUser(profile),
            ]),
        );
        const isManager = user.role === 'admin' || user.role === 'pengelola';

        return NextResponse.json({
            assets: assets.map((asset) => {
                const item =
                    asset.category === 'Barang'
                        ? itemById.get(asset.itemId ?? '') ?? null
                        : null;
                const room =
                    asset.category === 'Ruangan'
                        ? roomById.get(asset.roomId ?? '') ?? null
                        : null;
                const source = item ?? room;
                const locationId = source?.locationId ?? asset.locationId ?? '';
                const location = locationById.get(locationId) ?? null;
                const display = displayAsset(
                    asset,
                    source,
                    null,
                );

                return {
                    id: display.id,
                    code: display.code,
                    name: display.name,
                    category: display.category,
                    itemId: display.itemId,
                    roomId: display.roomId,
                    locationId: display.locationId,
                    quantity: display.quantity,
                    condition: display.condition,
                    status: display.status,
                    acquisitionDate: display.acquisitionDate,
                    price: display.price,
                    fundingSource: display.fundingSource,
                    description: display.description,
                    images: display.images,
                    createdAt: display.createdAt,
                    borrowingProgress: (() => {
                        const borrowing = borrowingByAssetId.get(
                            asset._id.toString(),
                        );
                        if (!borrowing) return null;
                        if (!borrowing.approvalStatus) {
                            throw new Error(
                                'Status peminjaman aktif tidak tersedia.',
                            );
                        }

                        const borrower =
                            borrowerProfilesById.get(
                                borrowing.userId.toString(),
                            );
                        return {
                            code: borrowing.code,
                            approvalStatus: borrowing.approvalStatus,
                            borrower: borrowing.borrower,
                            borrowerPhoto:
                                borrower?.avatar ?? '',
                            borrowerType:
                                borrower?.borrowerType ||
                                borrowing.borrowerType ||
                                '',
                            identity:
                                isManager ||
                                borrowing.userId.toString() === user.id
                                    ? borrower?.identityNumber ||
                                      borrowing.identity
                                    : '',
                            submittedAt: borrowing.submittedAt,
                            borrowDate: borrowing.borrowDate,
                            startTime: borrowing.startTime,
                            returnDate: borrowing.returnDate,
                            endTime: borrowing.endTime,
                        };
                    })(),
                    source: item
                        ? itemDetails(item)
                        : room
                          ? roomDetails(room)
                          : null,
                    location: location
                        ? {
                              code: location.code ?? '',
                              name: location.name ?? '',
                              type: location.type ?? '',
                              address: location.address ?? '',
                              area: location.area ?? '',
                              responsible: location.responsible ?? '',
                              phone: location.phone ?? '',
                              description: location.description ?? '',
                              images: safeImages(location.images, 'locations'),
                              createdAt: dateOnly(location.createdAt),
                              updatedAt: dateOnly(location.updatedAt),
                          }
                        : null,
                };
            }),
        });
    } catch (error) {
        return reportManagementError('catalog asset listing', error);
    }
}
export const GET = withActivity(GETHandler);
