import { withActivity } from '@/lib/server/activity';
import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ObjectId, type Collection } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import { getDb } from '@/lib/server/db';
import { readImageUrls } from '@/lib/server/image-url';
import {
    displayBorrowing,
    ensureBorrowingApprovalStatuses,
    InvalidBorrowingUploadError,
    removeBorrowingUpload,
    storeBorrowingUpload,
    type BorrowingAssetSnapshot,
    type BorrowingDocument,
} from '@/lib/server/borrowings';
import {
    ensureAssetDataModel,
    type AssetDocument,
} from '@/lib/server/assets';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import {
    displayManagedUser,
    type ManagedUserDocument,
} from '@/lib/server/user-management';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const documentFields = [
    'photo',
    'identityDocument',
    'applicationLetter',
    'proposalDocument',
    'organizationLetter',
    'otherDocument',
] as const;

type BorrowingAssetOption = Omit<BorrowingAssetSnapshot, 'quantity'>;
type SelectedBorrowingAsset = { id: string; quantity: number };
type ManagedAssetStatus = 'Tersedia' | 'Diproses Peminjam';
type AssetStatusChange = {
    assetId: ObjectId;
    from: ManagedAssetStatus;
    to: ManagedAssetStatus;
};
type ValidatedRequest =
    | { ok: false; error: string }
    | {
          ok: true;
          assets: SelectedBorrowingAsset[];
          borrower: string;
          identity: string;
          borrowerType: string;
          phone: string;
          email: string;
          category: string;
          organization: string;
          activityName: string | null;
          responsiblePerson: string;
          responsiblePhone: string;
          purpose: string;
          borrowDate: string;
          startTime: string;
          endDate: string;
          endTime: string;
          returnDate: string;
          participantCount: string | null;
          usageLocation: string | null;
      };

type BorrowerAccountProfile = {
    name: string;
    identity: string;
    borrowerType: string;
    phone: string;
    email: string;
    faculty: string;
    studyProgram: string;
    position: string;
    organizationName: string;
    borrowingContext: string;
    address: string;
    avatar: string;
    photo: string;
    hasAvatar: boolean;
};

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

async function rollbackAssetStatusChanges(
    assets: Collection<AssetDocument>,
    changes: AssetStatusChange[],
) {
    for (const change of [...changes].reverse()) {
        const result = await assets.updateOne(
            { _id: change.assetId, status: change.to },
            {
                $set: {
                    status: change.from,
                    updatedAt: new Date(),
                },
            },
        );
        if (result.modifiedCount !== 1) {
            throw new Error(
                'Status aset tidak dapat dipulihkan setelah pengajuan gagal.',
            );
        }
    }
}

function readText(form: FormData, key: string) {
    const value = form.get(key);
    return typeof value === 'string' ? value.trim() : '';
}

function isValidDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

function formatBorrowerType(value: string | null | undefined) {
    switch (value) {
        case 'mahasiswa':
            return 'Mahasiswa';
        case 'dosen':
            return 'Dosen';
        case 'staf':
            return 'Staff';
        case 'eksternal':
        case 'lainnya':
            return 'Pihak Eksternal';
        default:
            return 'Pihak Eksternal';
    }
}

function borrowerAccountProfile(
    user: ManagedUserDocument,
): BorrowerAccountProfile {
    const displayedUser = displayManagedUser(user);
    return {
        name: user.name,
        identity: user.identity_number ?? '',
        borrowerType: formatBorrowerType(user.borrower_type),
        phone: user.phone ?? '',
        email: user.email,
        faculty: user.faculty ?? '',
        studyProgram: user.study_program ?? '',
        position: user.position ?? '',
        organizationName: user.organization_name ?? '',
        borrowingContext: user.borrowing_context ?? '',
        address: user.address ?? '',
        avatar: displayedUser.avatar,
        photo: displayedUser.avatar,
        hasAvatar: Boolean(displayedUser.avatar),
    };
}

async function getBorrowableAssets(
    db: Awaited<ReturnType<typeof getDb>>,
    dateRange?: {
        start: string;
        startTime: string;
        end: string;
        endTime: string;
    },
): Promise<BorrowingAssetOption[]> {
    const availability = await getBorrowingAssetAvailability(db, dateRange);
    return availability
        .filter(
            (asset) =>
                asset.status === 'Tersedia' && asset.availableQuantity >= 1,
        )
        .map(({ status, totalQuantity, reservedQuantity, ...asset }) => asset);
}

function parseSelectedAssets(form: FormData) {
    const value = form.get('assets');
    if (typeof value !== 'string') return null;

    try {
        const parsed: unknown = JSON.parse(value);
        if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 20) {
            return null;
        }

        const selections = parsed.map((item) => {
            if (
                typeof item !== 'object' ||
                item === null ||
                !('id' in item) ||
                typeof item.id !== 'string' ||
                !ObjectId.isValid(item.id) ||
                !('quantity' in item) ||
                typeof item.quantity !== 'number' ||
                !Number.isSafeInteger(item.quantity) ||
                item.quantity < 1
            ) {
                return null;
            }
            return { id: item.id, quantity: item.quantity };
        });

        if (selections.some((item) => item === null)) return null;
        const validSelections = selections.filter(
            (item): item is SelectedBorrowingAsset => item !== null,
        );
        if (
            new Set(validSelections.map((item) => item.id)).size !==
            validSelections.length
        ) {
            return null;
        }
        return validSelections;
    } catch {
        return null;
    }
}

function readUpload(form: FormData, field: string) {
    const value = form.get(field);
    if (value === null || (value instanceof File && value.size === 0)) {
        return null;
    }
    return value instanceof File ? value : null;
}

function validateRequest(
    form: FormData,
    profile: BorrowerAccountProfile,
    imageUrls: Record<string, string[]>,
): ValidatedRequest {
    const borrower = profile.name.trim();
    const identity = profile.identity.trim();
    const borrowerType = profile.borrowerType;
    const phone = profile.phone.trim();
    const email = profile.email.trim();
    const category = readText(form, 'borrowingCategory');
    const organization = profile.organizationName.trim();
    const activityName = readText(form, 'activityName') || null;
    const responsiblePerson = profile.name.trim();
    const responsiblePhone = profile.phone.trim();
    const purpose = readText(form, 'purpose');
    const borrowDate = readText(form, 'borrowDate');
    const startTime = readText(form, 'startTime');
    const endDate = readText(form, 'endDate');
    const endTime = readText(form, 'endTime');
    const submittedReturnDate = readText(form, 'returnDate');
    const returnDate = submittedReturnDate || endDate;
    const participantCount = readText(form, 'participantCount') || null;
    const usageLocation = readText(form, 'usageLocation') || null;
    const assets = parseSelectedAssets(form);

    if (!borrower || borrower.length > 255) {
        return { ok: false, error: 'Nama lengkap wajib diisi.' };
    }
    if (!identity || identity.length > 50) {
        return { ok: false, error: 'NIM/NIP/NIK wajib diisi (maksimal 50 karakter).' };
    }
    if (
        !['Mahasiswa', 'Dosen', 'Staff', 'Pihak Eksternal'].includes(
            borrowerType,
        )
    ) {
        return { ok: false, error: 'Tipe peminjam tidak valid.' };
    }
    if (
        ['Mahasiswa', 'Dosen'].includes(borrowerType) &&
        (!profile.faculty.trim() || !profile.studyProgram.trim())
    ) {
        return {
            ok: false,
            error: 'Lengkapi fakultas dan program studi melalui menu Profil Saya.',
        };
    }
    if (
        ['Dosen', 'Staff', 'Pihak Eksternal'].includes(borrowerType) &&
        !profile.position.trim()
    ) {
        return {
            ok: false,
            error: 'Lengkapi jabatan melalui menu Profil Saya.',
        };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
        return { ok: false, error: 'Email peminjam tidak valid.' };
    }
    if (!phone || phone.length > 30) {
        return { ok: false, error: 'Nomor HP peminjam wajib diisi.' };
    }
    if (!['Individu', 'Organisasi', 'Kepanitiaan'].includes(category)) {
        return { ok: false, error: 'Jenis peminjaman tidak valid.' };
    }
    if (category !== 'Individu' && !organization) {
        return { ok: false, error: 'Nama organisasi atau kepanitiaan wajib diisi.' };
    }
    if (activityName && activityName.length > 255) {
        return { ok: false, error: 'Nama kegiatan maksimal 255 karakter.' };
    }
    if (!responsiblePerson || !responsiblePhone) {
        return { ok: false, error: 'Lengkapi data penanggung jawab di profil akun.' };
    }
    if (!assets) {
        return { ok: false, error: 'Pilih minimal satu aset yang valid.' };
    }
    if (!purpose || purpose.length > 2000) {
        return { ok: false, error: 'Tujuan penggunaan wajib diisi (maksimal 2000 karakter).' };
    }
    if (
        !isValidDate(borrowDate) ||
        !isValidDate(endDate) ||
        !/^\d{2}:\d{2}$/.test(startTime) ||
        !/^\d{2}:\d{2}$/.test(endTime) ||
        endDate < borrowDate ||
        (endDate === borrowDate && endTime <= startTime)
    ) {
        return { ok: false, error: 'Jadwal peminjaman tidak valid.' };
    }
    if (!isValidDate(returnDate) || returnDate < endDate) {
        return { ok: false, error: 'Tanggal pengembalian tidak valid.' };
    }
    if (
        participantCount &&
        (!/^\d+$/.test(participantCount) ||
            Number(participantCount) < 1 ||
            Number(participantCount) > 100000)
    ) {
        return { ok: false, error: 'Jumlah peserta tidak valid.' };
    }
    if (readText(form, 'agreement') !== 'true') {
        return { ok: false, error: 'Persetujuan peminjaman wajib diberikan.' };
    }
    if (
        !profile.hasAvatar &&
        !readUpload(form, 'photo') &&
        !imageUrls.photo?.length
    ) {
        return { ok: false, error: 'Foto profil peminjam wajib diunggah.' };
    }
    return {
        ok: true,
        assets,
        borrower,
        identity,
        borrowerType,
        phone,
        email,
        category,
        organization,
        responsiblePerson,
        responsiblePhone,
        purpose,
        borrowDate,
        startTime,
        endDate,
        endTime,
        returnDate,
        participantCount,
        usageLocation,
        activityName,
    };
}

function codeForToday() {
    return `PJM-${new Date().getFullYear()}-${randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;
}

async function GETHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user) {
            return errorResponse(
                'Sesi tidak valid. Silakan masuk kembali.',
                401,
            );
        }

        const showAll = new URL(request.url).searchParams.get('scope') === 'all';
        if (showAll && user.role === 'peminjam') {
            return errorResponse(
                'Akses seluruh data peminjaman hanya tersedia untuk pengelola.',
                403,
            );
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const borrowingCollection =
            db.collection<BorrowingDocument>('borrowings');
        await ensureBorrowingApprovalStatuses(borrowingCollection);
        const userId = new ObjectId(user.id);
        const [profile, borrowings, borrowableAssets] = await Promise.all([
            db
                .collection<ManagedUserDocument>('users')
                .findOne(
                    { _id: userId },
                    {
                        projection: {
                            name: 1,
                            email: 1,
                            phone: 1,
                            borrower_type: 1,
                            identity_number: 1,
                            faculty: 1,
                            study_program: 1,
                            position: 1,
                            organization_name: 1,
                            borrowing_context: 1,
                            address: 1,
                            avatar: 1,
                            imageUrls: 1,
                        },
                    },
                ),
            borrowingCollection
                .find(showAll ? {} : { userId })
                .sort({ createdAt: -1 })
                .toArray(),
            getBorrowableAssets(db),
        ]);

        if (!profile) {
            return errorResponse('Data akun tidak ditemukan.', 404);
        }

        const account = borrowerAccountProfile(profile);
        return NextResponse.json({
            profile: {
                name: account.name,
                email: account.email,
                phone: account.phone,
                borrowerType: account.borrowerType,
                identity: account.identity,
                faculty: account.faculty,
                studyProgram: account.studyProgram,
                position: account.position,
                organizationName: account.organizationName,
                borrowingContext: account.borrowingContext,
                address: account.address,
                avatar: account.avatar,
            },
            borrowings: borrowings.map((borrowing) => ({
                ...displayBorrowing(borrowing),
                isCurrentUser: borrowing.userId.equals(userId),
            })),
            borrowableAssets,
        });
    } catch (error) {
        return reportManagementError('borrowing listing', error);
    }
}

async function POSTHandler(request: Request) {
    const storedUploads: string[] = [];
    const assetStatusChanges: AssetStatusChange[] = [];
    let assetCollection: Collection<AssetDocument> | null = null;
    try {
        const user = await getSessionUser();
        if (!user) {
            return errorResponse(
                'Sesi tidak valid. Silakan masuk kembali.',
                401,
            );
        }

        const form = await request.formData();
        const imageUrls: Record<string, string[]> = {};
        for (const field of documentFields) {
            const result = readImageUrls(form, 1, `${field}Url`);
            if (result.error) return errorResponse(result.error);
            if (result.urls.length) imageUrls[field] = result.urls;
        }
        const db = await getDb();
        const profile = await db
            .collection<ManagedUserDocument>('users')
            .findOne(
                { _id: new ObjectId(user.id) },
                {
                    projection: {
                        name: 1,
                        email: 1,
                        phone: 1,
                        borrower_type: 1,
                        identity_number: 1,
                        faculty: 1,
                        study_program: 1,
                        position: 1,
                        organization_name: 1,
                        borrowing_context: 1,
                        address: 1,
                        avatar: 1,
                        imageUrls: 1,
                    },
                },
            );
        if (!profile) {
            return errorResponse('Data akun tidak ditemukan.', 404);
        }

        const account = borrowerAccountProfile(profile);
        const validated = validateRequest(form, account, imageUrls);
        if (!validated.ok) return errorResponse(validated.error);

        const rangeEnd =
            validated.endDate;
        const availableAssets = await getBorrowableAssets(db, {
            start: validated.borrowDate,
            startTime: validated.startTime,
            end: rangeEnd,
            endTime: validated.endTime,
        });
        const selectedAssets: BorrowingAssetSnapshot[] = [];

        for (const selection of validated.assets) {
            const availableAsset = availableAssets.find(
                (asset) => asset.id === selection.id,
            );
            if (!availableAsset) {
                const currentAsset = await db
                    .collection<AssetDocument>('assets')
                    .findOne(
                        { _id: new ObjectId(selection.id) },
                        { projection: { code: 1, status: 1 } },
                    );
                if (!currentAsset) {
                    return errorResponse(
                        'Aset yang dipilih tidak lagi ditemukan. Muat ulang daftar aset.',
                        409,
                    );
                }
                if (currentAsset.status !== 'Tersedia') {
                    return errorResponse(
                        `Status aset ${currentAsset.code} sekarang ${currentAsset.status}. Muat ulang daftar aset dan pilih aset yang tersedia.`,
                        409,
                    );
                }
                return errorResponse(
                    `Aset ${currentAsset.code} masih berstatus Tersedia di katalog, tetapi stok untuk jadwal ini sudah dialokasikan pada pengajuan lain yang waktunya bertumpang-tindih. Kurangi jumlah, pilih aset lain, atau ubah jadwal peminjaman.`,
                    409,
                );
            }
            if (selection.quantity > availableAsset.availableQuantity) {
                return errorResponse(
                    `Jumlah ${availableAsset.name} melebihi stok yang tersedia (${availableAsset.availableQuantity}).`,
                    409,
                );
            }
            if (
                availableAsset.type === 'Ruangan' &&
                selection.quantity !== 1
            ) {
                return errorResponse(
                    'Jumlah peminjaman setiap ruangan harus 1.',
                );
            }
            selectedAssets.push({
                ...availableAsset,
                quantity: selection.quantity,
            });
        }
        assetCollection = db.collection<AssetDocument>('assets');
        for (const asset of selectedAssets) {
            const assetId = new ObjectId(asset.id);
            const result = await assetCollection.updateOne(
                { _id: assetId, status: 'Tersedia' },
                {
                    $set: {
                        status: 'Diproses Peminjam',
                        updatedAt: new Date(),
                    },
                },
            );
            if (result.modifiedCount !== 1) {
                await rollbackAssetStatusChanges(
                    assetCollection,
                    assetStatusChanges,
                );
                assetStatusChanges.length = 0;
                return errorResponse(
                    `Status aset ${asset.code} berubah. Muat ulang daftar aset dan ajukan kembali.`,
                    409,
                );
            }
            assetStatusChanges.push({
                assetId,
                from: 'Tersedia',
                to: 'Diproses Peminjam',
            });
        }

        const documents: Record<string, string> = {};
        for (const field of documentFields) {
            if (field === 'photo' && account.hasAvatar) continue;
            const file = readUpload(form, field);
            if (!file) continue;
            const path = await storeBorrowingUpload(file, field === 'photo');
            documents[field] = path;
            storedUploads.push(path);
        }
        if (account.hasAvatar) {
            documents.photo = account.photo;
        }

        const assetTypes = Array.from(
            new Set(selectedAssets.map((asset) => asset.type)),
        );
        const assetType =
            assetTypes.length > 1
                ? 'Campuran'
                : assetTypes[0] ?? 'Barang';
        const quantity = selectedAssets.reduce(
            (total, asset) => total + asset.quantity,
            0,
        );
        const borrowings =
            db.collection<BorrowingDocument>('borrowings');
        await borrowings.createIndex({ code: 1 }, { unique: true });

        let code = codeForToday();
        while (await borrowings.findOne({ code }, { projection: { _id: 1 } })) {
            code = codeForToday();
        }

        const now = new Date();
        const document: BorrowingDocument = {
            _id: new ObjectId(),
            userId: new ObjectId(user.id),
            code,
            borrower: validated.borrower,
            identity: validated.identity,
            borrowerType: validated.borrowerType,
            faculty: account.faculty,
            studyProgram: account.studyProgram,
            position: account.position,
            phone: validated.phone,
            email: validated.email,
            address: account.address,
            organization:
                validated.category === 'Individu'
                    ? 'Individu'
                    : validated.organization,
            borrowingCategory: validated.category,
            activityName: validated.activityName,
            activityPosition: readText(form, 'activityPosition') || null,
            responsiblePerson: validated.responsiblePerson,
            responsiblePhone: validated.responsiblePhone,
            assets: selectedAssets,
            asset: selectedAssets
                .map(
                    (asset) =>
                        `${asset.name} (${asset.quantity} ${
                            asset.type === 'Barang' ? 'unit' : 'ruangan'
                        })`,
                )
                .join(', '),
            assetType,
            quantity,
            purpose: validated.purpose,
            usageLocation: validated.usageLocation,
            participantCount: validated.participantCount,
            borrowDate: validated.borrowDate,
            startTime: validated.startTime,
            endDate: validated.endDate,
            endTime: validated.endTime,
            returnDate: validated.returnDate,
            approvalStatus: 'Menunggu Persetujuan',
            submittedAt: now.toISOString().slice(0, 10),
            notes: readText(form, 'notes') || null,
            documents,
            imageUrls,
            createdAt: now,
            updatedAt: now,
        };

        await borrowings.insertOne(document);
        assetStatusChanges.length = 0;
        storedUploads.length = 0;
        return NextResponse.json(
            {
                borrowing: {
                    ...displayBorrowing(document),
                    isCurrentUser: true,
                },
            },
            { status: 201 },
        );
    } catch (error) {
        if (assetStatusChanges.length && assetCollection) {
            try {
                await rollbackAssetStatusChanges(
                    assetCollection,
                    assetStatusChanges,
                );
            } catch (rollbackError) {
                console.error(
                    'FAMS could not release assets after a failed borrowing submission:',
                    rollbackError,
                );
                return reportManagementError(
                    'borrowing submission rollback',
                    rollbackError,
                );
            }
        }
        await Promise.all(
            storedUploads.map(async (path) => {
                try {
                    await removeBorrowingUpload(path);
                } catch (cleanupError) {
                    console.error(
                        'FAMS could not remove a failed borrowing upload:',
                        cleanupError,
                    );
                }
            }),
        );
        if (error instanceof InvalidBorrowingUploadError) {
            return errorResponse(error.message);
        }
        return reportManagementError('borrowing submission', error);
    }
}
export const GET = withActivity(GETHandler);
export const POST = withActivity(POSTHandler);
