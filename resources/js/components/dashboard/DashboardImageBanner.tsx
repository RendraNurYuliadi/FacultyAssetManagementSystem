import type { ReactNode } from 'react';

type Props = {
    children: ReactNode;
    className?: string;
};

export default function DashboardImageBanner({
    children,
    className = '',
}: Props) {
    return (
        <section
            className={`relative isolate overflow-hidden bg-charcoal-900 text-white ${className}`}
        >
            <div
                aria-hidden="true"
                className="absolute inset-0 -z-20 bg-cover bg-center"
                style={{
                    backgroundImage:
                        "url('https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1600&q=85')",
                }}
            />
            <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-gradient-to-r from-charcoal-900/95 via-charcoal-900/80 to-charcoal-900/30"
            />
            {children}
        </section>
    );
}
