import type { IconName } from '../Icon';
import Icon from '../Icon';

type Props = {
    label: string;
    icon: IconName;
    onClick: () => void;
    tone?: 'neutral' | 'duplicate' | 'info' | 'warning' | 'danger' | 'success';
    disabled?: boolean;
    disabledReason?: string;
};

const toneStyles = {
    neutral:
        'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950',
    duplicate:
        'border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 hover:text-violet-800',
    info: 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 hover:text-sky-800',
    warning:
        'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800',
    danger:
        'border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-800',
    success:
        'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800',
};

export default function CrudActionButton({
    label,
    icon,
    onClick,
    tone = 'neutral',
    disabled = false,
    disabledReason,
}: Props) {
    return (
        <button
            type="button"
            title={disabled && disabledReason ? disabledReason : label}
            aria-label={label}
            onClick={onClick}
            disabled={disabled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${toneStyles[tone]}`}
        >
            <Icon name={icon} size={14} />
            <span>{label}</span>
        </button>
    );
}
