import type { ReactNode } from 'react';
import Icon from '../Icon';
import type { IconName } from '../Icon';

type Props = {
    icon: IconName;
    value: string;
    onChange: (value: string) => void;
    ariaLabel: string;
    active?: boolean;
    mobileOnly?: boolean;
    className: string;
    children: ReactNode;
};

export default function ResponsiveIconSelect({
    icon,
    value,
    onChange,
    ariaLabel,
    active = false,
    mobileOnly = false,
    className,
    children,
}: Props) {
    return (
        <div
            className={
                mobileOnly
                    ? 'asset-master-mobile-icon-select'
                    : 'asset-master-icon-select'
            }
            title={ariaLabel}
        >
            <Icon
                name={icon}
                size={16}
                className={`asset-master-icon-select-icon ${
                    active ? 'text-primary-600' : 'text-neutral-500'
                }`}
            />
            <select
                aria-label={ariaLabel}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className={className}
            >
                {children}
            </select>
        </div>
    );
}
