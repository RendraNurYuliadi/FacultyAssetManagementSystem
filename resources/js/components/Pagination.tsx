import Icon from './Icon';

type Props = {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
};

export default function Pagination({ page, totalPages, onChange }: Props) {
    if (totalPages <= 1) return null;

    const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

    return (
        <nav
            aria-label="Navigasi halaman"
            className="flex items-center justify-center gap-1.5"
        >
            <button
                type="button"
                disabled={page === 1}
                onClick={() => onChange(page - 1)}
                aria-label="Halaman sebelumnya"
                className="flex size-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
                <Icon name="chevron-left" size={16} />
            </button>

            {pages.map((number) => (
                <button
                    key={number}
                    type="button"
                    aria-current={page === number ? 'page' : undefined}
                    onClick={() => onChange(number)}
                    className={`flex size-9 items-center justify-center rounded-lg border text-xs font-semibold transition ${
                        page === number
                            ? 'border-neutral-950 bg-neutral-950 text-white'
                            : 'border-neutral-200 bg-white text-neutral-600 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700'
                    }`}
                >
                    {number}
                </button>
            ))}

            <button
                type="button"
                disabled={page === totalPages}
                onClick={() => onChange(page + 1)}
                aria-label="Halaman berikutnya"
                className="flex size-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
                <Icon name="chevron-right" size={16} />
            </button>
        </nav>
    );
}
