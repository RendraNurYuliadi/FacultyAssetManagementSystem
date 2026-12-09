import 'server-only';

export type ManagementImageCategory =
    | 'users'
    | 'organizations'
    | 'locations'
    | 'rooms'
    | 'items'
    | 'returns'
    | 'articles'
    | 'borrowings';

const publicImageRoot = '/assets/uploads/management/';
const cloudinaryAssetFolder = 'fams/assets';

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
            /^\/([^/]+)\/image\/upload\/v\d+\/fams\/assets\/(users|organizations|locations|rooms|items|returns|articles|borrowings)\/([0-9a-f-]{36})\.(jpg|png|webp)$/i,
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
