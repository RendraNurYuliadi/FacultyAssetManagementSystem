import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId, type Filter } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import {
    displayBorrowing,
    ensureBorrowingApprovalStatuses,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import {
    reportManagementError,
    requireBorrowingManager,
} from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = {
    params: Promise<{ id: string }>;
};

type AssetAvailabilityLockDocument = {
    _id: ObjectId;
    availabilityLock?: { token: string; expiresAt: Date };
};

async function releaseAssetAvailabilityLocks(
    db: Awaited<ReturnType<typeof getDb>>,
    assetIds: ObjectId[],
    token: string,
) {
    if (!assetIds.length) return;
    const result = await db
        .collection<AssetAvailabilityLockDocument>('assets')
        .updateMany(
            {
                _id: { $in: assetIds },
                'availabilityLock.token': token,
            },
            { $unset: { availabilityLock: '' } },
        );
    if (result.modifiedCount !== assetIds.length) {
        throw new Error(
            'Kunci pemeriksaan ketersediaan aset tidak dapat dilepas.',
        );
    }
}

async function acquireAssetAvailabilityLocks(
    db: Awaited<ReturnType<typeof getDb>>,
    assetIds: ObjectId[],
) {
    const token = new ObjectId().toString();
    const assets =
        db.collection<AssetAvailabilityLockDocument>('assets');
    const acquiredIds: ObjectId[] = [];
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 120_000);

    for (const assetId of [...assetIds].sort((a, b) =>
        a.toString().localeCompare(b.toString()),
    )) {
        const result = await assets.updateOne(
            {
                _id: assetId,
                $or: [
                    { availabilityLock: { $exists: false } },
                    { 'availabilityLock.expiresAt': { $lte: now } },
                ],
            },
            { $set: { availabilityLock: { token, expiresAt } } },
        );
        if (result.modifiedCount !== 1) {
            await releaseAssetAvailabilityLocks(
                db,
                acquiredIds,
                token,
            );
            return null;
        }
        acquiredIds.push(assetId);
    }

    return { assetIds: acquiredIds, token };
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'Data peminjaman tidak valid.' },
                { status: 400 },
            );
        }

        const db = await getDb();
        const borrowings = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        const borrowing = await borrowings.findOne({
            _id: new ObjectId(id),
            userId: new ObjectId(user.id),
        });
        if (!borrowing) {
            return NextResponse.json(
                { message: 'Data peminjaman tidak ditemukan.' },
                { status: 404 },
            );
        }
        if (borrowing.approvalStatus !== 'Menunggu Persetujuan') {
            return NextResponse.json(
                {
                    message:
                        'Hanya pengajuan yang masih menunggu persetujuan yang dapat dibatalkan.',
                },
                { status: 409 },
            );
        }

        const result = await borrowings.updateOne(
            {
                _id: borrowing._id,
                userId: new ObjectId(user.id),
                approvalStatus: 'Menunggu Persetujuan',
            },
            {
                $set: {
                    approvalStatus: 'Dibatalkan',
                    updatedAt: new Date(),
                },
            },
        );
        if (result.modifiedCount !== 1) {
            return NextResponse.json(
                {
                    message:
                        'Status pengajuan berubah. Muat ulang data lalu coba lagi.',
                },
                { status: 409 },
            );
        }

        return NextResponse.json({
            borrowing: displayBorrowing({
                ...borrowing,
                approvalStatus: 'Dibatalkan',
                updatedAt: new Date(),
            }),
        });
    } catch (error) {
        return reportManagementError('borrowing cancellation', error);
    }
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { message: 'Data peminjaman tidak valid.' },
                { status: 400 },
            );
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return NextResponse.json(
                { message: 'Keputusan persetujuan tidak valid.' },
                { status: 400 },
            );
        }
        if (
            typeof payload !== 'object' ||
            payload === null ||
            !('approvalStatus' in payload) ||
            (payload.approvalStatus !== 'Disetujui' &&
                payload.approvalStatus !== 'Tidak Disetujui')
        ) {
            return NextResponse.json(
                { message: 'Status persetujuan tidak valid.' },
                { status: 422 },
            );
        }

        const db = await getDb();
        const borrowings = db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowings);
        const approvalStatus = payload.approvalStatus;
        const pendingFilter: Filter<BorrowingDocument> = {
            _id: new ObjectId(id),
            approvalStatus: 'Menunggu Persetujuan',
        };
        const borrowing = await borrowings.findOne(pendingFilter);
        if (!borrowing) {
            return NextResponse.json(
                {
                    message: 'Pengajuan tidak ditemukan atau sudah diproses.',
                },
                { status: 409 },
            );
        }

        const reviewedAt = new Date();
        let availabilityLocks:
            | { assetIds: ObjectId[]; token: string }
            | null = null;
        try {
            if (approvalStatus === 'Disetujui') {
                const requestedAssets = borrowing.assets ?? [];
                if (
                    !requestedAssets.length ||
                    requestedAssets.some(
                        (asset) => !ObjectId.isValid(asset.id),
                    )
                ) {
                    return NextResponse.json(
                        { message: 'Data aset pada pengajuan tidak valid.' },
                        { status: 409 },
                    );
                }

                const assetIds = Array.from(
                    new Set(requestedAssets.map((asset) => asset.id)),
                ).map((assetId) => new ObjectId(assetId));
                availabilityLocks =
                    await acquireAssetAvailabilityLocks(db, assetIds);
                if (!availabilityLocks) {
                    return NextResponse.json(
                        {
                            message:
                                'Ketersediaan aset sedang diperiksa oleh pengelola lain. Coba proses pengajuan kembali.',
                        },
                        { status: 409 },
                    );
                }

                const availability = await getBorrowingAssetAvailability(
                    db,
                    {
                        start: borrowing.borrowDate,
                        startTime: borrowing.startTime,
                        end: borrowing.returnDate || borrowing.endDate,
                        endTime: '23:59',
                    },
                    assetIds,
                    borrowing._id,
                );
                const availabilityById = new Map(
                    availability.map((asset) => [asset.id, asset]),
                );
                const unavailableAsset = requestedAssets.find((asset) => {
                    const current = availabilityById.get(asset.id);
                    return (
                        !current ||
                        current.status === 'Tidak Aktif' ||
                        current.availableQuantity < asset.quantity
                    );
                });
                if (unavailableAsset) {
                    const current = availabilityById.get(
                        unavailableAsset.id,
                    );
                    return NextResponse.json(
                        {
                            message: current
                                ? `Stok ${current.name} tidak mencukupi untuk jadwal ini. Tersedia ${current.availableQuantity} dari ${current.totalQuantity} unit.`
                                : 'Salah satu aset pada pengajuan tidak ditemukan.',
                        },
                        { status: 409 },
                    );
                }
            }

            const result = await borrowings.updateOne(
                pendingFilter,
                {
                    $set: {
                        approvalStatus,
                        reviewedBy: new ObjectId(access.user.id),
                        reviewedAt,
                        updatedAt: reviewedAt,
                    },
                },
            );
            if (result.modifiedCount !== 1) {
                return NextResponse.json(
                    {
                        message:
                            'Pengajuan sudah diproses pengguna lain. Muat ulang data.',
                    },
                    { status: 409 },
                );
            }

            return NextResponse.json({
                borrowing: displayBorrowing({
                    ...borrowing,
                    approvalStatus,
                    reviewedBy: new ObjectId(access.user.id),
                    reviewedAt,
                    updatedAt: reviewedAt,
                }),
            });
        } finally {
            if (availabilityLocks) {
                await releaseAssetAvailabilityLocks(
                    db,
                    availabilityLocks.assetIds,
                    availabilityLocks.token,
                );
            }
        }
    } catch (error) {
        return reportManagementError('borrowing approval decision', error);
    }
}
export const DELETE = withActivity(DELETEHandler);
export const PATCH = withActivity(PATCHHandler);
