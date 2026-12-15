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
    getBorrowingAssetAvailability,
    type BorrowingAssetAvailability,
} from '@/lib/server/borrowing-availability';
import {
    displayManagedUser,
    type ManagedUserDocument,
} from '@/lib/server/user-management';
import { getQrProcessedReturnAssetKeys } from '@/lib/server/returns';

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

function isValidDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

function availabilityStatus(
    asset: AssetDocument,
    availability: Pick<
        BorrowingAssetAvailability,
        | 'availableQuantity'
        | 'totalQuantity'
        | 'reservedQuantity'
        | 'borrowedQuantity'
        | 'pendingBorrowingQuantity'
        | 'returnPendingQuantity'
        | 'maintenanceQuantity'
    >,
) {
    if (asset.status === 'Tidak Aktif') return 'Tidak Aktif';
    if (availability.availableQuantity > 0) return 'Tersedia';
    if (availability.returnPendingQuantity > 0) {
        return 'Diproses Pengembalian';
    }
    if (availability.borrowedQuantity > 0) return 'Dipinjam';
    if (availability.pendingBorrowingQuantity > 0) {
        return 'Diproses Peminjam';
    }
    if (availability.maintenanceQuantity >= availability.totalQuantity) {
        return asset.status === 'Maintenance'
            ? 'Maintenance'
            : 'Diproses Maintenance';
    }
    if (asset.status === 'Diproses Pengembalian') {
        return 'Diproses Pengembalian';
    }
    if (asset.status === 'Dipinjam' && availability.reservedQuantity > 0) {
        return 'Dipinjam';
    }
    return 'Diproses Peminjam';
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

async function GETHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        const searchParams = new URL(request.url).searchParams;
        const start = searchParams.get('start') ?? '';
        const end = searchParams.get('end') ?? '';
        if (
            (start || end) &&
            (!isValidDate(start) || !isValidDate(end) || end < start)
        ) {
            return NextResponse.json(
                { message: 'Periode ketersediaan aset tidak valid.' },
                { status: 400 },
            );
        }
        const dateRange =
            start && end
                ? {
                      start,
                      startTime: '00:00',
                      end,
                      endTime: '23:59',
                  }
                : undefined;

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
        const availability = await getBorrowingAssetAvailability(
            db,
            dateRange,
            assets.map((asset) => asset._id),
        );
        const availabilityByAssetId = new Map(
            availability.map((item) => [item.id, item]),
        );
        const itemById = new Map(
            items.map((item) => [item._id.toString(), item]),
        );
        const roomById = new Map(
            rooms.map((room) => [room._id.toString(), room]),
        );
        const locationById = new Map(
            locations.map((location) => [location._id.toString(), location]),
        );
        const assetsWithBorrowingProgress = assets;
        const borrowingsByAssetId = new Map<string, BorrowingDocument[]>();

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
            const qrProcessedReturnAssetKeys =
                await getQrProcessedReturnAssetKeys(
                    db,
                    activeBorrowings.map((borrowing) => borrowing._id),
                );
            const assetsById = new Map(
                assetsWithBorrowingProgress.map((asset) => [
                    asset._id.toString(),
                    asset,
                ]),
            );

            for (const borrowing of activeBorrowings) {
                for (const borrowingAsset of borrowing.assets ?? []) {
                    const asset = assetsById.get(borrowingAsset.id);
                    if (!asset) continue;

                    if (
                        qrProcessedReturnAssetKeys.has(
                            `${borrowing._id.toString()}:${borrowingAsset.id}`,
                        )
                    ) {
                        continue;
                    }

                    const key = asset._id.toString();
                    const assetBorrowings =
                        borrowingsByAssetId.get(key) ?? [];
                    if (
                        !assetBorrowings.some((item) =>
                            item._id.equals(borrowing._id),
                        )
                    ) {
                        assetBorrowings.push(borrowing);
                        borrowingsByAssetId.set(key, assetBorrowings);
                    }
                }
            }
        }
        const borrowerIds = Array.from(
            new Set(
                Array.from(borrowingsByAssetId.values())
                    .flat()
                    .map((borrowing) => borrowing.userId.toString()),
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
                const stock = availabilityByAssetId.get(
                    asset._id.toString(),
                );
                const totalQuantity =
                    stock?.totalQuantity ??
                    (asset.category === 'Ruangan' ? 1 : asset.quantity);
                const availableQuantity = stock?.availableQuantity ?? 0;
                const currentAvailability = stock ?? {
                    availableQuantity,
                    totalQuantity,
                    reservedQuantity: 0,
                    borrowedQuantity: 0,
                    pendingBorrowingQuantity: 0,
                    returnPendingQuantity: 0,
                    maintenanceQuantity: 0,
                    statusBreakdown: [],
                };

                return {
                    id: display.id,
                    code: display.code,
                    name: display.name,
                    category: display.category,
                    itemId: display.itemId,
                    roomId: display.roomId,
                    locationId: display.locationId,
                    quantity: display.quantity,
                    totalQuantity,
                    availableQuantity,
                    reservedQuantity:
                        currentAvailability.reservedQuantity,
                    borrowedQuantity:
                        currentAvailability.borrowedQuantity,
                    pendingBorrowingQuantity:
                        currentAvailability.pendingBorrowingQuantity,
                    returnPendingQuantity:
                        currentAvailability.returnPendingQuantity,
                    maintenanceQuantity:
                        currentAvailability.maintenanceQuantity,
                    statusBreakdown:
                        currentAvailability.statusBreakdown,
                    availabilityStatus: availabilityStatus(
                        asset,
                        currentAvailability,
                    ),
                    condition: display.condition,
                    status: display.status,
                    acquisitionDate: display.acquisitionDate,
                    price: display.price,
                    fundingSource: display.fundingSource,
                    description: display.description,
                    images: display.images,
                    createdAt: display.createdAt,
                    borrowingProgress: (
                        borrowingsByAssetId.get(asset._id.toString()) ?? []
                    ).map((borrowing) => {
                        if (!borrowing.approvalStatus) {
                            throw new Error(
                                'Status peminjaman aktif tidak tersedia.',
                            );
                        }
                        const borrowedAsset = borrowing.assets?.find(
                            (item) => item.id === asset._id.toString(),
                        );
                        if (!borrowedAsset) {
                            throw new Error(
                                'Jumlah aset pada tiket peminjaman tidak tersedia.',
                            );
                        }

                        const borrower =
                            borrowerProfilesById.get(
                                borrowing.userId.toString(),
                            );
                        return {
                            code: borrowing.code,
                            quantity: borrowedAsset.quantity,
                            approvalStatus: borrowing.approvalStatus,
                            borrower: borrowing.borrower,
                            borrowerPhoto: borrower?.avatar ?? '',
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
                    }),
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
