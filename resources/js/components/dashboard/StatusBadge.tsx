import type { ReactNode } from 'react';
import Icon from '../Icon';
import {
    getStatusColorClass,
    getStatusIconName,
    getStatusLabel,
} from '../../lib/status-colors';

type StatusBadgeProps = {
    status: string;
    children?: ReactNode;
    className?: string;
    iconOnlyOnMobile?: boolean;
};

export default function StatusBadge({
    status,
    children,
    className = '',
    iconOnlyOnMobile = false,
}: StatusBadgeProps) {
    return (
        <span
            title={getStatusLabel(status)}
            aria-label={getStatusLabel(status)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium ring-1 ${getStatusColorClass(status)} ${className}`}
        >
            <Icon name={getStatusIconName(status)} size={14} />
            <span
                className={`status-badge-label ${iconOnlyOnMobile ? 'sr-only md:not-sr-only' : ''}`}
            >
                {children ?? getStatusLabel(status)}
            </span>
        </span>
    );
}
