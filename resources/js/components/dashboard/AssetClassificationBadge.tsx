import Icon from '../Icon';
import type { IconName } from '../Icon';

type Classification =
    | 'Gedung'
    | 'Area'
    | 'Kompleks'
    | 'Ruang Kelas'
    | 'Laboratorium'
    | 'Ruang Rapat'
    | 'Ruang Dosen'
    | 'Ruang Administrasi'
    | 'Elektronik'
    | 'Peralatan Komputer'
    | 'Peralatan Kantor'
    | 'Furniture'
    | 'Peralatan Laboratorium'
    | 'Peralatan Multimedia'
    | 'Peralatan Kebersihan'
    | 'Barang'
    | 'Ruangan'
    | 'Lainnya';

type Props = {
    value: string;
    className?: string;
    iconOnlyOnMobile?: boolean;
};

const styles: Record<Classification, { className: string; icon: IconName }> = {
    Gedung: {
        className: 'border-orange-200 bg-orange-50 text-orange-700',
        icon: 'building-2',
    },
    Area: {
        className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        icon: 'map-pin',
    },
    Kompleks: {
        className: 'border-violet-200 bg-violet-50 text-violet-700',
        icon: 'building',
    },
    'Ruang Kelas': {
        className: 'border-blue-200 bg-blue-50 text-blue-700',
        icon: 'book',
    },
    Laboratorium: {
        className: 'border-cyan-200 bg-cyan-50 text-cyan-700',
        icon: 'hard-drive',
    },
    'Ruang Rapat': {
        className: 'border-amber-200 bg-amber-50 text-amber-700',
        icon: 'users',
    },
    'Ruang Dosen': {
        className: 'border-indigo-200 bg-indigo-50 text-indigo-700',
        icon: 'user-round',
    },
    'Ruang Administrasi': {
        className: 'border-slate-200 bg-slate-50 text-slate-700',
        icon: 'clipboard-list',
    },
    Elektronik: {
        className: 'border-blue-200 bg-blue-50 text-blue-700',
        icon: 'hard-drive',
    },
    'Peralatan Komputer': {
        className: 'border-indigo-200 bg-indigo-50 text-indigo-700',
        icon: 'hard-drive',
    },
    'Peralatan Kantor': {
        className: 'border-amber-200 bg-amber-50 text-amber-700',
        icon: 'clipboard-list',
    },
    Furniture: {
        className: 'border-orange-200 bg-orange-50 text-orange-700',
        icon: 'building-2',
    },
    'Peralatan Laboratorium': {
        className: 'border-cyan-200 bg-cyan-50 text-cyan-700',
        icon: 'activity',
    },
    'Peralatan Multimedia': {
        className: 'border-violet-200 bg-violet-50 text-violet-700',
        icon: 'image',
    },
    'Peralatan Kebersihan': {
        className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        icon: 'check-circle',
    },
    Barang: {
        className: 'border-orange-200 bg-orange-50 text-orange-700',
        icon: 'package',
    },
    Ruangan: {
        className: 'border-blue-200 bg-blue-50 text-blue-700',
        icon: 'building',
    },
    Lainnya: {
        className: 'border-neutral-200 bg-neutral-50 text-neutral-700',
        icon: 'layers',
    },
};

export default function AssetClassificationBadge({
    value,
    className = '',
    iconOnlyOnMobile = false,
}: Props) {
    const classification =
        value in styles ? (value as Classification) : 'Lainnya';
    const style = styles[classification];

    return (
        <span
            title={value || classification}
            aria-label={value || classification}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${style.className} ${className}`}
        >
            <Icon name={style.icon} size={13} />
            <span
                className={`asset-classification-label ${iconOnlyOnMobile ? 'sr-only md:not-sr-only' : ''}`}
            >
                {value || classification}
            </span>
        </span>
    );
}
