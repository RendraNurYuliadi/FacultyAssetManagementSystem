import 'server-only';

export type ManagementImageCategory =
    | 'users'
    | 'organizations'
    | 'locations'
    | 'rooms'
    | 'items'
    | 'returns'
    | 'complaints'
    | 'articles'
    | 'borrowings'
    | 'testimonials';

const publicImageRoot = '/assets/uploads/management/';
const cloudinaryAssetFolder = 'fams/assets';

export function isExternalImageUrl(value: unknown): value is string {
    if (typeof value !== 'string' || value.length > 2048) return false;
    try {
        const url = new URL(value);
        return (
            url.protocol === 'https:' &&
            !!url.hostname &&
            !url.username &&
            !url.password
        );
    } catch {
        return false;
    }
}

export function safeExternalImageUrls(value: unknown, max = 10) {
    if (!Array.isArray(value)) return [];
    const urls: string[] = [];
    for (const entry of value) {
        if (typeof entry !== 'string') continue;
        const url = entry.trim();
        if (isExternalImageUrl(url)) urls.push(url);
    }
    return urls.slice(0, max);
}

export function readImageUrls(
    form: FormData,
    max = 10,
    key = 'imageUrls',
): { urls: string[]; error: string | null } {
    const value = form.get(key);
    if (value === null) return { urls: [], error: null };
    if (typeof value !== 'string') {
        return { urls: [], error: 'Daftar URL gambar tidak valid.' };
    }

    let parsed: unknown;
    try {
        parsed = JSON.parse(value);
    } catch {
        return { urls: [], error: 'Daftar URL gambar tidak valid.' };
    }
    if (!Array.isArray(parsed)) {
        return { urls: [], error: 'Daftar URL gambar tidak valid.' };
    }
    if (parsed.length > max) {
        return { urls: [], error: `Maksimal ${max} URL gambar.` };
    }

    const urls: string[] = [];
    for (const entry of parsed) {
        if (typeof entry !== 'string') {
            return { urls: [], error: 'URL gambar tidak valid.' };
        }
        const url = entry.trim();
        if (!url) continue;
        if (!isExternalImageUrl(url)) {
            return {
                urls: [],
                error: 'URL gambar harus berupa URL HTTPS yang valid.',
            };
        }
        urls.push(url);
    }
    return { urls, error: null };
}

export function getCloudinaryManagementImagePublicId(
    value: string,
    category?: ManagementImageCategory,
) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    if (!cloudName) return null;

    try {
        const url = new URL(value);
        if (
            url.protocol !== 'https:' ||
            url.hostname !== 'res.cloudinary.com' ||
            url.port ||
            url.search ||
            url.hash
        ) {
            return null;
        }

        const match = url.pathname.match(
            /^\/([^/]+)\/image\/upload\/v\d+\/fams\/assets\/(users|organizations|locations|rooms|items|returns|complaints|articles|borrowings|testimonials)\/([0-9a-f-]{36})\.(jpg|png|webp)$/i,
        );
        if (!match || match[1] !== cloudName) return null;
        if (category && match[2] !== category) return null;

        return `${cloudinaryAssetFolder}/${match[2]}/${match[3]}`;
    } catch {
        return null;
    }
}

export function isManagementImageUrl(
    value: unknown,
    category: ManagementImageCategory,
) {
    if (typeof value !== 'string') return false;
    const localPattern = new RegExp(
        `^${publicImageRoot.replaceAll('/', '\\/')}(${category})\\/[0-9a-f-]{36}\\.(jpg|png|webp)$`,
        'i',
    );
    return (
        localPattern.test(value) ||
        getCloudinaryManagementImagePublicId(value, category) !== null
    );
}
