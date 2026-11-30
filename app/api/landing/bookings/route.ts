import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import {
    displayBorrowing,
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
    type BorrowingAssetSnapshot,
} from '@/lib/server/borrowings';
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
        const collection =
            (await getDb()).collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(collection);
        const borrowings = await collection
            .find({
                approvalStatus: {
                    $in: ['Disetujui', 'Menunggu Persetujuan'],
                },
            })
            .sort({ createdAt: -1 })
            .toArray();
        const today = localDateString(new Date());

        const bookings = borrowings.flatMap((borrowing, index) => {
            const data = displayBorrowing(borrowing);
            const start = dateOnly(data.borrowDate);
            const end =
                dateOnly(data.returnDate) ||
                dateOnly(data.endDate) ||
                start;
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
                const images = safeImages([
                    ...(asset.images ?? []),
                    asset.image,
                    ...(asset.source?.images ?? []),
                ]);
                const locationImages = safeImages(
                    asset.locationDetails?.images,
                );
                return {
                    id: asset.id || undefined,
                    name: asset.name,
                    type: asset.type,
                    code: asset.code || undefined,
                    quantity: asset.quantity,
                    image: images[0],
                    location:
                        asset.location || asset.locationDetails?.name || '',
                    condition: asset.condition || undefined,
                    summary: asset.summary || undefined,
                    images,
                    locationImages,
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
                    borrower: 'Informasi peminjam dilindungi',
                    borrowerType: '',
                    identity: '',
                    phone: '',
                    email: '',
                    purpose: '',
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
                        borrower: 'Informasi peminjam dilindungi',
                        borrowerType: '',
                        start,
                        startTime: data.startTime,
                        end: dateOnly(data.endDate) || end,
                        endTime: data.endTime,
                        returnDate: end,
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
