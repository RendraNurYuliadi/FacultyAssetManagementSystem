import { useEffect, useRef, useState } from 'react';
import Icon from '../Icon';
import Breadcrumb from './Breadcrumb';
import NotificationDropdown from './NotificationDropdown';
import UserDropdown from './UserDropdown';

type Props = {
    onOpenSidebar: () => void;
};

export default function Header({ onOpenSidebar }: Props) {
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
    const mobileSearchRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (mobileSearchOpen) {
            mobileSearchRef.current?.focus();
        }
    }, [mobileSearchOpen]);

    return (
        <header className="sticky top-0 z-30 bg-white px-3 pt-3 sm:px-6 sm:pt-4 lg:px-8">
            <div className="dashboard-header-bar flex h-14 w-full shrink-0 items-center justify-between gap-2 rounded-card border border-white/10 bg-charcoal-900 px-2.5 text-white shadow-xl shadow-black/15 sm:h-[76px] sm:gap-4 sm:px-6 lg:px-8">
                <div className="flex h-full min-w-0 flex-1 items-center gap-3">
                    <button
                        type="button"
                        onClick={onOpenSidebar}
                        aria-label="Buka menu navigasi"
                        className="dashboard-header-control flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-xl bg-primary-500 text-white transition hover:bg-primary-600 sm:h-12 sm:w-12 lg:hidden"
                    >
                        <Icon name="menu" size={20} />
                    </button>
                    <div className="min-w-0 flex-1 self-center">
                        <Breadcrumb />
                    </div>
                </div>

                <div className="flex h-full shrink-0 items-center gap-1 sm:gap-2">
                    <form
                        role="search"
                        action="/dashboard/aset/katalog"
                        method="get"
                        className="hidden h-10 w-48 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 transition focus-within:border-white/25 focus-within:bg-white/10 xl:flex xl:w-52 2xl:w-60"
                    >
                        <Icon
                            name="search"
                            size={16}
                            className="shrink-0 text-white/55"
                        />
                        <input
                            type="search"
                            name="search"
                            aria-label="Cari aset di katalog"
                            placeholder="Cari aset..."
                            className="w-full border-0 bg-transparent text-xs text-white outline-none placeholder:text-white/50 focus:ring-0"
                        />
                        <span className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] text-white/55">
                            /
                        </span>
                    </form>

                    {/* Mobile Search */}
                    <div className="flex min-w-0 items-center gap-1 xl:hidden">
                        {mobileSearchOpen && (
                            <form
                                role="search"
                                action="/dashboard/aset/katalog"
                                method="get"
                            >
                                <input
                                    ref={mobileSearchRef}
                                    type="search"
                                    name="search"
                                    aria-label="Cari aset di katalog"
                                    placeholder="Cari..."
                                    onKeyDown={(event) => {
                                        if (event.key === 'Escape') {
                                            setMobileSearchOpen(false);
                                        }
                                    }}
                                    className="h-11 w-[min(32vw,7.5rem)] rounded-xl border border-white/10 bg-white/5 px-2.5 text-xs text-white outline-none placeholder:text-white/50 focus:border-white/25 focus:bg-white/10 focus:ring-0 sm:h-12 sm:px-3"
                                />
                                <button type="submit" className="sr-only">
                                    Cari katalog aset
                                </button>
                            </form>
                        )}
                        <button
                            type="button"
                            aria-label={
                                mobileSearchOpen
                                    ? 'Tutup pencarian'
                                    : 'Buka pencarian'
                            }
                            aria-expanded={mobileSearchOpen}
                            onClick={() => setMobileSearchOpen((open) => !open)}
                            className="dashboard-header-control flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-xl border border-white/10 bg-white/5 text-white/80 transition hover:bg-white/10 hover:text-white sm:h-12 sm:w-12"
                        >
                            {mobileSearchOpen ? (
                                <Icon
                                    name="close"
                                    size={20}
                                    className="text-white/80"
                                />
                            ) : (
                                <Icon
                                    name="search"
                                    size={20}
                                    className="text-white/80"
                                />
                            )}
                        </button>
                    </div>

                    <div className="mx-1 hidden h-7 w-px bg-white/15 sm:block" />

                    <NotificationDropdown />

                    <div className="mx-1 hidden h-7 w-px bg-white/15 sm:block" />

                    <UserDropdown />
                </div>
            </div>
        </header>
    );
}
