import type { ReactNode } from 'react';
import Icon from '../Icon';
import {
    getStatusColorClass,
    getStatusIconName,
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
            title={iconOnlyOnMobile ? status : undefined}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium ring-1 ${getStatusColorClass(status)} ${className}`}
        >
            <Icon name={getStatusIconName(status)} size={14} />
            {iconOnlyOnMobile ? (
                <span className="sr-only md:not-sr-only">
                    {children ?? status}
                </span>
            ) : (
                children ?? status
            )}
        </span>
    );
}
