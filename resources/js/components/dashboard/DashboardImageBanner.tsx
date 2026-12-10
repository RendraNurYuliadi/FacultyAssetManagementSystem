import type { ReactNode } from 'react';
import Icon from '../Icon';
import type { IconName } from '../Icon';

type Props = {
    children: ReactNode;
    className?: string;
    icon?: IconName;
};

export default function DashboardImageBanner({
    children,
    className = '',
    icon,
}: Props) {
    return (
        <section
            className={`relative isolate overflow-hidden border border-white/10 bg-charcoal-900 text-white shadow-[0_18px_45px_rgba(23,23,23,0.16)] ${className}`}
        >
            <div
                aria-hidden="true"
                className="absolute -top-32 -right-32 -z-10 size-96 rounded-full bg-primary-500/[0.10] blur-3xl"
            />
            <div
                aria-hidden="true"
                className="absolute -bottom-40 left-1/4 -z-10 size-96 rounded-full bg-orange-950/30 blur-3xl"
            />
            <div
                aria-hidden="true"
                className="absolute inset-0 -z-20 opacity-55"
                style={{
                    backgroundImage:
                        'radial-gradient(circle at 82% 18%, rgba(249,115,22,0.16) 0, rgba(249,115,22,0.16) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
                    backgroundSize: '22px 22px, 42px 42px, 42px 42px',
                }}
            />
            <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-primary-400/70 to-transparent"
            />
            <div
                aria-hidden="true"
                className="absolute -right-24 -top-32 -z-10 size-80 rounded-full border border-primary-400/[0.14]"
            />
            <div
                aria-hidden="true"
                className="absolute -right-10 -top-16 -z-10 size-52 rounded-full border border-white/[0.08]"
            />
            {icon && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-5 right-5 z-0 flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-primary-300/50 sm:top-7 sm:right-7 sm:size-16"
                >
                    <Icon
                        name={icon}
                        className="h-7 w-7 sm:h-8 sm:w-8"
                    />
                </div>
            )}
            {children}
        </section>
    );
}
