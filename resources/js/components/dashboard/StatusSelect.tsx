import type { ReactNode } from 'react';
import Icon from '../Icon';
import { getStatusIconName } from '../../lib/status-colors';

type StatusSelectProps = {
    value: string;
    onChange: (value: string) => void;
    children: ReactNode;
    className: string;
    ariaLabel?: string;
    required?: boolean;
};

export default function StatusSelect({
    value,
    onChange,
    children,
    className,
    ariaLabel = 'Pilih status',
    required = false,
}: StatusSelectProps) {
    return (
        <div className="relative">
            <Icon
                name={getStatusIconName(value)}
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-gray-500"
            />
            <select
                aria-label={ariaLabel}
                required={required}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className={className}
                style={{ paddingLeft: '2.25rem' }}
            >
                {children}
            </select>
        </div>
    );
}
