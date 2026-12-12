import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/server/db';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import { getBorrowingCalendarEnds } from '@/lib/server/borrowing-calendar';
import {
    displayBorrowing,
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
    type BorrowingAssetSnapshot,
} from '@/lib/server/borrowings';
import {
    publicManagedUserAvatar,
    type ManagedUserDocument,
} from '@/lib/server/user-management';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const colors = [
    ['#C2410C', '#FFF0E5'],
    ['#404040', '#F0F0F0'],
    ['#EA580C', '#FFEDD5'],
    ['#171717', '#E5E5E5'],
    ['#9A3412', '#FDE8D7'],
];

const allowedImage =
    /^\/assets\/uploads\/management\/(?:items|rooms|locations)\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/i;

function localDateString(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function dateOnly(value: string | undefined) {
    const date = value?.slice(0, 10) ?? '';
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '';
}

function safeImages(images: string[] | undefined) {
    return (images ?? []).filter(
        (image): image is string =>
            typeof image === 'string' && allowedImage.test(image),
    );
}

export async function GET() {
    try {
        const db = await getDb();
        const collection = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(collection);
        const borrowings = await collection
            .find({
                approvalStatus: {
                    $in: ['Disetujui', 'Menunggu Persetujuan'],
                },
            })
            .sort({ createdAt: -1 })
            .toArray();
        const borrowerIds = Array.from(
            new Set(borrowings.map((borrowing) => borrowing.userId.toString())),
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
                              avatar: 1,
                              imageUrls: 1,
                          },
                      },
                  )
                  .toArray()
            : [];
        const borrowerImages = new Map(
            borrowerProfiles.map((profile) => [
                profile._id.toString(),
                publicManagedUserAvatar(profile),
            ]),
        );
        const calendarEnds = await getBorrowingCalendarEnds(db, borrowings);
        const assetIds = Array.from(
            new Set(
                borrowings
                    .flatMap((borrowing) => borrowing.assets ?? [])
                    .map((asset) => asset.id)
                    .filter(
                        (id): id is string =>
                            typeof id === 'string' && ObjectId.isValid(id),
                    ),
            ),
        ).map((id) => new ObjectId(id));
        const currentAssets = assetIds.length
            ? await getBorrowingAssetAvailability(
                  db,
                  undefined,
                  assetIds,
              )
            : [];
        const currentAssetsById = new Map(
            currentAssets.map((asset) => [asset.id, asset]),
        );
        const today = localDateString(new Date());

        const bookings = borrowings.flatMap((borrowing, index) => {
            const data = displayBorrowing(borrowing);
            const borrowerImage =
                borrowerImages.get(borrowing.userId.toString()) ?? '';
            const start = dateOnly(data.borrowDate);
            const scheduledEnd =
                dateOnly(data.returnDate) ||
                dateOnly(data.endDate) ||
                start;
            const end =
                calendarEnds.get(borrowing._id.toString()) || scheduledEnd;
            if (!start || !end) return [];

            const sourceAssets: BorrowingAssetSnapshot[] =
                data.assets.length > 0
                    ? data.assets
                    : [
                          {
                              id: '',
                              code: '',
                              name: data.asset || 'Aset',
                              type: 'Barang',
                              image: '',
                              location: '',
                              condition: '',
                              availableQuantity: 0,
                              summary: '',
                              quantity: data.quantity || 1,
                          },
                      ];
            const assets = sourceAssets.map((asset) => {
                const currentAsset = asset.id
                    ? currentAssetsById.get(asset.id)
                    : undefined;
                const source = asset.source ?? currentAsset?.source;
                const locationDetails =
                    asset.locationDetails ?? currentAsset?.locationDetails;
                const images = safeImages([
                    ...(asset.images ?? []),
                    asset.image,
                    ...(asset.source?.images ?? []),
                    ...(currentAsset?.images ?? []),
                    ...(currentAsset?.source?.images ?? []),
                ]);
                const locationImages = safeImages([
                    ...(asset.locationDetails?.images ?? []),
                    ...(currentAsset?.locationDetails?.images ?? []),
                ]);
                const details: [string, string][] = [];
                const addDetail = (
                    label: string,
                    value: string | number | undefined,
                ) => {
                    if (value !== undefined && String(value).trim()) {
                        details.push([label, String(value)]);
                    }
                };
                addDetail('Kode sumber', source?.code);
                addDetail('Nama sumber', source?.name);
                addDetail('Jenis sumber', source?.kind || source?.category);
                addDetail('Merek', source?.brand);
                addDetail('Model', source?.model);
                addDetail('Spesifikasi', source?.specification);
                addDetail('Satuan', source?.unit);
                addDetail('Lantai', source?.floor);
                addDetail('Nomor ruangan', source?.roomNumber);
                addDetail(
                    'Kapasitas',
                    source?.capacity
                        ? `${source.capacity} orang`
                        : source?.capacity,
                );
                addDetail(
                    'Luas sumber',
                    source?.area ? `${source.area} m²` : source?.area,
                );
                addDetail('Penanggung jawab sumber', source?.responsiblePerson);
                addDetail('Fasilitas', source?.facilities?.join(', '));
                addDetail('Status sumber', source?.status);
                addDetail('Keterangan sumber', source?.description);
                addDetail('Sumber dibuat', source?.createdAt);
                addDetail('Sumber diperbarui', source?.updatedAt);
                addDetail(
                    'Tanggal perolehan aset',
                    asset.acquisitionDate || currentAsset?.acquisitionDate,
                );
                const price = asset.price ?? currentAsset?.price;
                addDetail(
                    'Harga perolehan',
                    price === undefined
                        ? undefined
                        : new Intl.NumberFormat('id-ID', {
                              style: 'currency',
                              currency: 'IDR',
                              maximumFractionDigits: 0,
                          }).format(price),
                );
                addDetail(
                    'Sumber dana',
                    asset.fundingSource || currentAsset?.fundingSource,
                );
                addDetail('Kode lokasi', locationDetails?.code);
                addDetail('Nama lokasi', locationDetails?.name);
                addDetail('Jenis lokasi', locationDetails?.type);
                addDetail('Alamat lokasi', locationDetails?.address);
                addDetail('Luas lokasi', locationDetails?.area);
                addDetail(
                    'Penanggung jawab lokasi',
                    locationDetails?.responsible,
                );
                addDetail('Telepon lokasi', locationDetails?.phone);
                addDetail('Keterangan lokasi', locationDetails?.description);
                addDetail('Lokasi dibuat', locationDetails?.createdAt);
                addDetail('Lokasi diperbarui', locationDetails?.updatedAt);
                return {
                    id: asset.id || undefined,
                    name: asset.name || currentAsset?.name || 'Aset',
                    type: asset.type,
                    code: asset.code || currentAsset?.code || undefined,
                    quantity: asset.quantity,
                    image: images[0],
                    location:
                        asset.location ||
                        locationDetails?.name ||
                        currentAsset?.location ||
                        '',
                    condition:
                        asset.condition || currentAsset?.condition || undefined,
                    summary:
                        asset.summary || currentAsset?.summary || undefined,
                    images,
                    locationImages,
                    details,
                };
            });
            const primaryAsset = sourceAssets[0];
            const assetName =
                sourceAssets.length > 1
                    ? `${primaryAsset.name} +${sourceAssets.length - 1}`
                    : primaryAsset.name || data.asset || 'Aset';
            const status =
                data.approvalStatus === 'Disetujui' &&
                today >= start &&
                today <= end
                    ? 'Berlangsung'
                    : data.approvalStatus === 'Disetujui'
                      ? 'Disetujui'
                      : 'Menunggu';
            const [color, colorLight] = colors[index % colors.length];

            return [
                {
                    id: data.code || data.id,
                    asset: assetName,
                    assetCode: primaryAsset.code || data.code,
                    category: primaryAsset.type || data.assetType,
                    borrower: data.borrower || 'Peminjam terdaftar',
                    borrowerImage,
                    borrowerType: data.borrowerType || '',
                    identity: '',
                    phone: '',
                    email: '',
                    organization: data.organization || '',
                    purpose: data.purpose || '',
                    start,
                    end,
                    color,
                    colorLight,
                    status,
                    publicView: true,
                    details: {
                        id: data.code || data.id,
                        code: data.code,
                        asset: assetName,
                        assetType:
                            data.assetType || primaryAsset.type || 'Barang',
                        status,
                        borrower: data.borrower || 'Peminjam terdaftar',
                        borrowerImage,
                        borrowerType: data.borrowerType || '',
                        organization: data.organization || '',
                        purpose: data.purpose || '',
                        start,
                        submittedAt: data.submittedAt,
                        startTime: data.startTime,
                        end: dateOnly(data.endDate) || end,
                        endTime: data.endTime,
                        returnDate: end,
                        usageLocation: data.usageLocation,
                        activityName: data.activityName,
                        activityPosition: data.activityPosition,
                        participantCount: data.participantCount,
                        borrowingCategory: data.borrowingCategory,
                        hideBorrowerDetails: true,
                        assets,
                    },
                },
            ];
        });

        return NextResponse.json({ bookings });
    } catch (error) {
        return reportManagementError('public landing booking calendar', error);
    }
}
