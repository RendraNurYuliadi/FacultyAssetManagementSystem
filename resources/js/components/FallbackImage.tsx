import { useState, type ImgHTMLAttributes } from 'react';

export type FallbackKind = 'asset' | 'profile' | 'content';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'onError'> & {
    src?: string | null;
    fallback?: FallbackKind;
};

const fallbackSources: Record<FallbackKind, string> = {
    asset: '/images/fams-asset-placeholder.svg',
    profile: '/images/fams-profile-placeholder.svg',
    content: '/images/fams-content-placeholder.svg',
};

export default function FallbackImage({
    src,
    fallback = 'content',
    ...imageProps
}: Props) {
    const source = typeof src === 'string' && src.trim() ? src.trim() : null;
    const fallbackSource = fallbackSources[fallback];
    const [failedSource, setFailedSource] = useState<string | null>(null);
    const displaySource =
        source && source !== failedSource ? source : fallbackSource;

    return (
        <img
            {...imageProps}
            src={displaySource}
            onError={() => {
                if (source && displaySource !== fallbackSource) {
                    setFailedSource(source);
                }
            }}
        />
    );
}
