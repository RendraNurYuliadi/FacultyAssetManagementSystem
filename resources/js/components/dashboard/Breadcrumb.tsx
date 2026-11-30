
import { Link, usePage } from '@/lib/next-compat';
import { dashboardMenu, settingsMenu } from '../config/dashboard-menu';
import type { DashboardMenuItem } from '../../types/dashboard';

type Crumb = {
    title: string;
    href: string;
};

function findBreadcrumb(
    items: DashboardMenuItem[],
    pathname: string,
    parents: Crumb[] = [],
): Crumb[] | null {
    for (const item of items) {
        const current = [...parents, {
            title: item.title,
            href: item.href,
        }];

        if (item.children) {
            const result = findBreadcrumb(
                item.children,
                pathname,
                current,
            );

            if (result) return result;
        }

        if (item.href === pathname) {
            return current;
        }
    }

    return null;
}

export default function Breadcrumb() {
    const { url } = usePage();
    const pathname = url.split('?')[0].replace(/\/$/, '') || '/dashboard';

    const items = [...dashboardMenu, ...settingsMenu];

    const matchedBreadcrumbs = findBreadcrumb(items, pathname);
    const breadcrumbs = matchedBreadcrumbs
        ? matchedBreadcrumbs.length > 1
            ? [{ title: 'Dashboard', href: '/dashboard' }, ...matchedBreadcrumbs]
            : matchedBreadcrumbs
        : [
              {
                  title:
                      pathname
                          .split('/')
                          .filter(Boolean)
                          .pop()
                          ?.replace(/-/g, ' ') ?? 'Halaman',
                  href: pathname,
              },
          ];

    return (
        <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1 overflow-hidden text-xs sm:gap-2"
        >
            {breadcrumbs.map((item, index) => {
                const active = index === breadcrumbs.length - 1;

                return (
                    <div
                        key={`${item.href}-${index}`}
                        className="flex min-w-0 items-center gap-1 sm:gap-2"
                    >
                        {index > 0 && (
                            <span className="shrink-0 text-white/40">&gt;</span>
                        )}

                        {active ? (
                            <span
                                aria-current="page"
                                className="flex min-w-0 items-center gap-2 truncate font-semibold capitalize text-white"
                            >
                                <span className="size-2 shrink-0 rounded-full bg-primary-500" />
                                <span className="truncate">{item.title}</span>
                            </span>
                        ) : (
                            <Link
                                href={item.href}
                                className="truncate capitalize text-white/55 transition hover:text-white"
                            >
                                {item.title}
                            </Link>
                        )}
                    </div>
                );
            })}
        </nav>
    );
}
