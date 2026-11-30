import Icon from './Icon';

export default function AssetImagePlaceholder({
    compact = false,
}: {
    compact?: boolean;
}) {
    return (
        <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-[#F3F0EC]"
        >
            <span
                className={`flex items-center justify-center rounded-xl bg-white text-orange-600 shadow-[0_8px_24px_rgba(23,23,23,0.12)] ${
                    compact ? 'size-8 rounded-lg' : 'size-14'
                }`}
            >
                <Icon name="box" size={compact ? 17 : 28} />
            </span>
        </div>
    );
}
