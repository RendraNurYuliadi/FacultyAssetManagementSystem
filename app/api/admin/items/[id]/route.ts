import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    handleManagementImageError,
    isManagementImageUrl,
    removeOldManagementImage,
    removeReplacedManagementImage,
    reportManagementError,
    requireBorrowingManager,
    storeManagementImage,
} from '@/lib/server/management';
import { ensureAssetDataModel } from '@/lib/server/assets';
import { getDb } from '@/lib/server/db';
import {
    readImageUrls,
    safeExternalImageUrls,
} from '@/lib/server/image-url';
import {
    displayLocation,
    type LocationDisplay,
    type LocationDocument,
} from '@/lib/server/locations';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_ITEM_IMAGES = 10;
const categories = [
    'Elektronik',
    'Peralatan Komputer',
    'Peralatan Kantor',
    'Furniture',
    'Peralatan Laboratorium',
    'Peralatan Multimedia',
    'Peralatan Kebersihan',
    'Lainnya',
] as const;
const units = [
    'Unit',
    'Buah',
    'Set',
    'Pasang',
    'Paket',
    'Lusin',
    'Meter',
    'Roll',
    'Lainnya',
] as const;
const statuses = ['Aktif', 'Tidak Aktif'] as const;

type ItemDocument = {
    _id: ObjectId;
    code: string;
    name: string;
    category: (typeof categories)[number];
    brand: string;
    model: string;
    specification: string;
    unit: (typeof units)[number];
    locationId: string;
    responsiblePerson: string;
    description: string;
    status: (typeof statuses)[number];
    rfidCode: string;
    images: string[];
    imageUrls?: string[];
    createdAt?: Date | string;
    updatedAt?: Date | string;
};

type RouteContext = { params: Promise<{ id: string }> };

function readText(form: FormData, key: string) {
    const value = form.get(key);
    return typeof value === 'string' ? value.trim() : '';
}

function readItem(form: FormData) {
    return {
        code: readText(form, 'code').toUpperCase(),
        name: readText(form, 'name'),
        category: readText(form, 'category'),
        brand: readText(form, 'brand'),
        model: readText(form, 'model'),
        specification: readText(form, 'specification'),
        unit: readText(form, 'unit'),
        locationId: readText(form, 'locationId'),
        responsiblePerson: readText(form, 'responsiblePerson'),
        description: readText(form, 'description'),
        status: readText(form, 'status'),
        rfidCode: readText(form, 'rfidCode').toUpperCase(),
    };
}

function validateItem(item: ReturnType<typeof readItem>) {
    if (!item.code || item.code.length > 40) {
        return 'Kode barang wajib diisi (maksimal 40 karakter).';
    }
    if (!item.name || item.name.length > 255) {
        return 'Nama barang wajib diisi (maksimal 255 karakter).';
    }
    if (!categories.some((category) => category === item.category)) {
        return 'Kategori barang tidak valid.';
    }
    if (item.brand.length > 255 || item.model.length > 255) {
        return 'Merek dan model maksimal 255 karakter.';
    }
    if (!units.some((unit) => unit === item.unit)) {
        return 'Satuan barang tidak valid.';
    }
    if (!ObjectId.isValid(item.locationId)) {
        return 'Lokasi barang wajib dipilih.';
    }
    if (!item.responsiblePerson || item.responsiblePerson.length > 255) {
        return 'Penanggung jawab wajib diisi (maksimal 255 karakter).';
    }
    if (item.specification.length > 2000 || item.description.length > 2000) {
        return 'Spesifikasi dan deskripsi maksimal 2000 karakter.';
    }
    if (!statuses.some((status) => status === item.status)) {
        return 'Status barang tidak valid.';
    }
    if (!item.rfidCode || item.rfidCode.length > 100) {
        return 'Kode RFID wajib diisi (maksimal 100 karakter).';
    }
    return null;
}

function isDuplicateKey(error: unknown) {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
    );
}

function readImageFiles(form: FormData): File[] | null {
    const values = form.getAll('images');
    if (!values.every((value): value is File => value instanceof File)) {
        return null;
    }
    return values;
}

function readRetainedImages(
    form: FormData,
    existingImages: string[],
): string[] | null {
    const value = form.get('retainedImages');
    if (value === null) return existingImages;
    if (typeof value !== 'string') return null;

    let parsed: unknown;
    try {
        parsed = JSON.parse(value);
    } catch {
        return null;
    }
    if (
        !Array.isArray(parsed) ||
        !parsed.every((image: unknown) => typeof image === 'string')
    ) {
        return null;
    }

    const existing = new Set(existingImages);
    if (parsed.some((image: string) => !existing.has(image))) return null;
    return [...new Set(parsed as string[])];
}

function dateOnly(value: Date | string | undefined) {
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    if (typeof value === 'string') return value.slice(0, 10);
    return '';
}

function displayItem(
    item: ItemDocument,
    location: LocationDisplay | null,
) {
    const uploadedImages = Array.isArray(item.images)
        ? item.images.filter((image) => isManagementImageUrl(image, 'items'))
        : [];
    const imageUrls = safeExternalImageUrls(item.imageUrls, MAX_ITEM_IMAGES);
    return {
        id: item._id.toString(),
        code: item.code,
        name: item.name,
        category: item.category,
        brand: item.brand,
        model: item.model,
        specification: item.specification,
        unit: item.unit,
        locationId:
            typeof item.locationId === 'string' ? item.locationId : '',
        location,
        responsiblePerson: item.responsiblePerson,
        description: item.description,
        status: item.status,
        rfidCode: item.rfidCode,
        images: uploadedImages.length > 0 ? uploadedImages : imageUrls,
        uploadedImages,
        imageUrls,
        createdAt: dateOnly(item.createdAt),
        updatedAt: dateOnly(item.updatedAt),
    };
}

function errorResponse(message: string, status = 422) {
    return NextResponse.json({ message }, { status });
}

async function PATCHHandler(request: Request, { params }: RouteContext) {
    const storedImages: string[] = [];
    let imagesPersisted = false;
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return errorResponse('ID barang tidak valid.', 400);
        }

        const form = await request.formData();
        const item = readItem(form);
        const validationError = validateItem(item);
        if (validationError) return errorResponse(validationError);
        const category = categories.find((value) => value === item.category);
        const unit = units.find((value) => value === item.unit);
        const status = statuses.find((value) => value === item.status);
        if (!category || !unit || !status) {
            return errorResponse('Data barang tidak valid.');
        }

        const files = readImageFiles(form);
        if (!files) return errorResponse('File foto barang tidak valid.');
        const { urls: imageUrls, error: imageUrlError } = readImageUrls(
            form,
            MAX_ITEM_IMAGES,
        );
        if (imageUrlError) return errorResponse(imageUrlError);

        const db = await getDb();
        await ensureAssetDataModel(db);
        const itemId = new ObjectId(id);
        const items = db.collection<ItemDocument>('items');
        const existing = await items.findOne({ _id: itemId });
        if (!existing) return errorResponse('Barang tidak ditemukan.', 404);

        const locationExists = await db
            .collection<LocationDocument>('locations')
            .findOne({ _id: new ObjectId(item.locationId) });
        if (!locationExists) {
            return errorResponse('Lokasi barang tidak ditemukan.', 404);
        }

        if (
            await items.findOne({
                _id: { $ne: itemId },
                $or: [{ code: item.code }, { rfidCode: item.rfidCode }],
            })
        ) {
            return errorResponse('Kode barang atau kode RFID sudah digunakan.', 409);
        }
        if (await db.collection('rooms').findOne({ rfidCode: item.rfidCode })) {
            return errorResponse('Kode RFID sudah digunakan oleh ruangan lain.', 409);
        }

        const existingImages = Array.isArray(existing.images)
            ? existing.images
            : [];
        const retainedImages = readRetainedImages(form, existingImages);
        if (!retainedImages) {
            return errorResponse('Daftar foto barang tidak valid.');
        }
        if (retainedImages.length + files.length > MAX_ITEM_IMAGES) {
            return errorResponse(`Maksimal ${MAX_ITEM_IMAGES} foto untuk satu barang.`);
        }

        for (const file of files) {
            storedImages.push(
                await storeManagementImage(file, 'items'),
            );
        }

        const images = [...retainedImages, ...storedImages];
        await items.updateOne(
            { _id: itemId },
            {
                $set: {
                    ...item,
                    category,
                    unit,
                    status,
                    images,
                    imageUrls,
                    updatedAt: new Date(),
                },
            },
        );
        imagesPersisted = true;

        const retained = new Set(images);
        await Promise.all(
            existingImages
                .filter((image) => !retained.has(image))
                .map((image) => removeReplacedManagementImage(image)),
        );

        const saved = await items.findOne({ _id: itemId });
        return NextResponse.json({
            item: saved
                ? displayItem(saved, displayLocation(locationExists))
                : null,
        });
    } catch (error) {
        if (!imagesPersisted) {
            await Promise.all(storedImages.map((image) => removeOldManagementImage(image)));
        }
        const imageError = handleManagementImageError(error);
        if (imageError) return imageError;
        if (isDuplicateKey(error)) {
            return errorResponse('Kode barang atau kode RFID sudah digunakan.', 409);
        }
        return reportManagementError('item update', error);
    }
}

async function DELETEHandler(_request: Request, { params }: RouteContext) {
    try {
        const access = await requireBorrowingManager();
        if (access.response) return access.response;

        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return errorResponse('ID barang tidak valid.', 400);
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const items = db.collection<ItemDocument>('items');
        const itemId = new ObjectId(id);
        const existing = await items.findOne({ _id: itemId });
        if (!existing) return errorResponse('Barang tidak ditemukan.', 404);

        const assetExists = await db.collection('assets').findOne(
            { itemId: id },
            { projection: { _id: 1 } },
        );
        if (assetExists) {
            return errorResponse(
                'Barang tidak dapat dihapus karena masih digunakan oleh aset.',
                409,
            );
        }

        await items.deleteOne({ _id: itemId });
        await Promise.all(
            (Array.isArray(existing.images) ? existing.images : []).map(
                (image) => removeOldManagementImage(image),
            ),
        );
        return NextResponse.json({ deleted: true });
    } catch (error) {
        return reportManagementError('item deletion', error);
    }
}
export const PATCH = withActivity(PATCHHandler);
export const DELETE = withActivity(DELETEHandler);
