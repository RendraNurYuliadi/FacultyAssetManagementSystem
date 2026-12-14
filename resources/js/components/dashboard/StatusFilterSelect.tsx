import type { ReactNode } from 'react';
import Icon from '../Icon';
import { getStatusIconName } from '../../lib/status-colors';

type StatusFilterSelectProps = {
    value: string;
    onChange: (value: string) => void;
    children: ReactNode;
    className: string;
    allValue?: string;
    ariaLabel?: string;
    compactOnMobile?: boolean;
    mobileOnly?: boolean;
};

export default function StatusFilterSelect({
    value,
    onChange,
    children,
    className,
    allValue = 'Semua',
    ariaLabel = 'Filter berdasarkan status',
    compactOnMobile = false,
    mobileOnly = false,
}: StatusFilterSelectProps) {
    const hasSpecificStatus = value !== allValue;
    const compact = compactOnMobile || mobileOnly;

    return (
        <div
            className={`relative ${compact ? 'status-filter-select-compact' : ''} ${
                mobileOnly ? 'dashboard-mobile-status-filter-select' : ''
            }`}
        >
            <Icon
                name="filter"
                size={15}
                className={`status-filter-select-icon pointer-events-none absolute z-10 ${
                    compact && hasSpecificStatus
                        ? 'text-primary-600'
                        : 'text-gray-400'
                } ${compact ? '' : 'left-3 top-1/2 -translate-y-1/2'}`}
            />
            {hasSpecificStatus && (
                <Icon
                    name={getStatusIconName(value)}
                    size={15}
                    className={`status-filter-select-secondary-icon pointer-events-none absolute left-8 top-1/2 z-10 -translate-y-1/2 text-gray-600`}
                />
            )}
            <select
                aria-label={ariaLabel}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className={className}
                style={{ paddingLeft: hasSpecificStatus ? '3.25rem' : '2.25rem' }}
            >
                {children}
            </select>
        </div>
    );
}
