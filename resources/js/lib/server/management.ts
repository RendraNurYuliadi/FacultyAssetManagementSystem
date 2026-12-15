import 'server-only';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSessionUser, type SessionUser } from './auth';
import {
    getCloudinaryManagementImagePublicId,
    isManagementImageUrl,
    type ManagementImageCategory,
} from './image-url';

const imageTypes = {
    'image/jpeg': { extension: 'jpg', signature: (data: Buffer) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff },
    'image/png': { extension: 'png', signature: (data: Buffer) => data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
    'image/webp': { extension: 'webp', signature: (data: Buffer) => data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP' },
} as const;

const maxImageSize = 5 * 1024 * 1024;
export class InvalidManagementImageError extends Error {}

const cloudinaryAssetFolder = 'fams/assets';
const imageRoot = path.join(
    process.cwd(),
    'public',
    'assets',
    'uploads',
    'management',
);
const publicImageRoot = '/assets/uploads/management/';

export class ManagementImageCleanupError extends Error {
    readonly originalError: unknown;

    constructor(originalError: unknown) {
        super(
            'Data berhasil diperbarui, tetapi foto lama gagal dihapus dari penyimpanan.',
        );
        this.name = 'ManagementImageCleanupError';
        this.originalError = originalError;
    }
}

function validateManagementImageBuffer(
    contents: Buffer,
    mime: string,
    maxBytes = maxImageSize,
) {
    const type = imageTypes[mime as keyof typeof imageTypes];
    if (!type || contents.length < 1 || contents.length > maxBytes) {
        throw new InvalidManagementImageError(
            `Foto harus JPG, PNG, atau WEBP dan maksimal ${Math.floor(maxBytes / (1024 * 1024))} MB.`,
        );
    }
    if (!type.signature(contents)) {
        throw new InvalidManagementImageError(
            'Isi file tidak sesuai dengan format gambar.',
        );
    }
    return type;
}

function cloudinaryCredentials() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    if (!cloudName || !apiKey || !apiSecret) {
        throw new Error('Konfigurasi Cloudinary belum lengkap.');
    }
    return { cloudName, apiKey, apiSecret };
}

function signCloudinaryParameters(
    parameters: Record<string, string>,
    apiSecret: string,
) {
    const serialized = Object.entries(parameters)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, value]) => `${key}=${value}`)
        .join('&');
    return createHash('sha1')
        .update(`${serialized}${apiSecret}`)
        .digest('hex');
}

async function destroyCloudinaryImage(publicId: string) {
    const { cloudName, apiKey, apiSecret } = cloudinaryCredentials();
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const parameters = { public_id: publicId, timestamp };
    const form = new FormData();
    form.set('public_id', publicId);
    form.set('timestamp', timestamp);
    form.set('api_key', apiKey);
    form.set(
        'signature',
        signCloudinaryParameters(parameters, apiSecret),
    );

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`,
        { method: 'POST', body: form },
    );
    const payload: unknown = await response.json().catch(() => null);
    if (
        !response.ok ||
        typeof payload !== 'object' ||
        payload === null ||
        !('result' in payload) ||
        (payload.result !== 'ok' && payload.result !== 'not found')
    ) {
        throw new Error('Cloudinary gagal menghapus foto.');
    }
}

export async function requireAdmin(): Promise<
    | { user: SessionUser; response?: never }
    | { user?: never; response: NextResponse }
> {
    const user = await getSessionUser();
    if (!user) {
        return {
            response: NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            ),
        };
    }
    if (user.role !== 'admin') {
        return {
            response: NextResponse.json(
                { message: 'Akses hanya tersedia untuk administrator.' },
                { status: 403 },
            ),
        };
    }
    return { user };
}

export async function requireBorrowingManager(): Promise<
    | { user: SessionUser; response?: never }
    | { user?: never; response: NextResponse }
> {
    const user = await getSessionUser();
    if (!user) {
        return {
            response: NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            ),
        };
    }
    if (user.role !== 'admin' && user.role !== 'pengelola') {
        return {
            response: NextResponse.json(
                {
                    message:
                        'Akses hanya tersedia untuk pengelola atau administrator.',
                },
                { status: 403 },
            ),
        };
    }
    return { user };
}

export async function requireClearConfirmation(request: Request) {
    let payload: unknown;
    try {
        payload = await request.json();
    } catch {
        return NextResponse.json(
            { message: 'Konfirmasi penghapusan tidak valid.' },
            { status: 400 },
        );
    }

    if (
        typeof payload !== 'object' ||
        payload === null ||
        !('confirmation' in payload) ||
        payload.confirmation !== 'HAPUS'
    ) {
        return NextResponse.json(
            { message: 'Ketik HAPUS untuk mengonfirmasi penghapusan.' },
            { status: 422 },
        );
    }
    return null;
}

export async function storeManagementImage(
    file: File,
    category: ManagementImageCategory,
) {
    if (file.size < 1 || file.size > maxImageSize) {
        throw new InvalidManagementImageError(
            'Foto harus JPG, PNG, atau WEBP dan maksimal 5 MB.',
        );
    }

    const contents = Buffer.from(await file.arrayBuffer());
    return storeCloudinaryManagementImageBuffer(
        contents,
        file.type,
        category,
    );
}

export async function storeManagementImageBuffer(
    contents: Buffer,
    mime: string,
    category: ManagementImageCategory,
) {
    return storeCloudinaryManagementImageBuffer(contents, mime, category);
}

export async function storeCloudinaryManagementImageBuffer(
    contents: Buffer,
    mime: string,
    category: ManagementImageCategory,
    maxBytes = maxImageSize,
) {
    const type = validateManagementImageBuffer(contents, mime, maxBytes);
    const { cloudName, apiKey, apiSecret } = cloudinaryCredentials();
    const publicId = `${cloudinaryAssetFolder}/${category}/${randomUUID()}`;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const parameters = { public_id: publicId, timestamp };
    const form = new FormData();
    form.set(
        'file',
        new Blob([new Uint8Array(contents)], { type: mime }),
        `${randomUUID()}.${type.extension}`,
    );
    form.set('public_id', publicId);
    form.set('timestamp', timestamp);
    form.set('api_key', apiKey);
    form.set(
        'signature',
        signCloudinaryParameters(parameters, apiSecret),
    );

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
        { method: 'POST', body: form },
    );
    const payload: unknown = await response.json().catch(() => null);
    if (
        !response.ok ||
        typeof payload !== 'object' ||
        payload === null ||
        !('secure_url' in payload) ||
        typeof payload.secure_url !== 'string' ||
        !isManagementImageUrl(payload.secure_url, category)
    ) {
        throw new Error('Cloudinary gagal menyimpan foto.');
    }

    return payload.secure_url;
}

export { isManagementImageUrl };

export async function removeManagementImage(value: unknown) {
    if (typeof value !== 'string') return;
    if (!value.startsWith(publicImageRoot)) {
        const publicId =
            getCloudinaryManagementImagePublicId(value);
        if (publicId) await destroyCloudinaryImage(publicId);
        return;
    }

    const relativePath = value.slice(publicImageRoot.length);
    if (!/^(users|organizations|locations|rooms|items|returns|complaints|articles|borrowings|testimonials)\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(relativePath)) {
        return;
    }

    const root = path.resolve(imageRoot);
    const target = path.resolve(root, relativePath);
    if (!target.startsWith(`${root}${path.sep}`)) return;

    try {
        await unlink(target);
    } catch (error) {
        if (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === 'ENOENT'
        ) {
            return;
        }
        throw error;
    }
}

export function reportManagementError(scope: string, error: unknown) {
    console.error(`FAMS ${scope} request failed:`, error);
    if (error instanceof ManagementImageCleanupError) {
        console.error(
            'FAMS image cleanup failed after the record update:',
            error.originalError,
        );
        return NextResponse.json(
            { message: error.message },
            { status: 503 },
        );
    }
    return NextResponse.json(
        { message: 'Terjadi kesalahan saat memproses data. Silakan coba lagi.' },
        { status: 500 },
    );
}

export function handleManagementImageError(error: unknown) {
    if (error instanceof InvalidManagementImageError) {
        return NextResponse.json({ message: error.message }, { status: 422 });
    }
    return null;
}

export async function removeOldManagementImage(
    value: unknown,
    replacement?: string,
) {
    if (typeof value !== 'string' || value === replacement) return;
    try {
        await removeManagementImage(value);
    } catch (error) {
        console.error('FAMS could not remove an old management image:', error);
    }
}

export async function removeReplacedManagementImage(
    value: unknown,
    replacement?: string,
) {
    if (typeof value !== 'string' || value === replacement) return;
    try {
        await removeManagementImage(value);
    } catch (error) {
        throw new ManagementImageCleanupError(error);
    }
}
