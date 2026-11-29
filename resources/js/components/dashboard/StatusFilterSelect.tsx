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
};

export default function StatusFilterSelect({
    value,
    onChange,
    children,
    className,
    allValue = 'Semua',
    ariaLabel = 'Filter berdasarkan status',
}: StatusFilterSelectProps) {
    const hasSpecificStatus = value !== allValue;

    return (
        <div className="relative">
            <Icon
                name="filter"
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-gray-400"
            />
            {hasSpecificStatus && (
                <Icon
                    name={getStatusIconName(value)}
                    size={15}
                    className="pointer-events-none absolute left-8 top-1/2 z-10 -translate-y-1/2 text-gray-600"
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
