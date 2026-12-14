import Icon from '../Icon';

type AccountScopeSelectProps = {
    value: 'mine' | 'all';
    onChange: (value: 'mine' | 'all') => void;
    compactOnMobile?: boolean;
    mobileOnly?: boolean;
};

export default function AccountScopeSelect({
    value,
    onChange,
    compactOnMobile = false,
    mobileOnly = false,
}: AccountScopeSelectProps) {
    const compact = compactOnMobile || mobileOnly;

    return (
        <div
            className={`relative ${compact ? 'account-scope-select-compact' : ''} ${
                mobileOnly ? 'dashboard-mobile-scope-select' : ''
            }`}
        >
            <Icon
                name={value === 'all' ? 'users' : 'user'}
                size={16}
                className={`pointer-events-none absolute z-10 text-neutral-500 ${
                    compact
                        ? 'account-scope-select-icon'
                        : 'left-3 top-1/2 -translate-y-1/2'
                }`}
            />
            <select
                aria-label="Pilih cakupan data"
                value={value}
                onChange={(event) =>
                    onChange(event.target.value === 'all' ? 'all' : 'mine')
                }
                className="w-full rounded-xl border border-neutral-200 bg-white py-3 pr-3.5 pl-10 text-sm text-neutral-700 outline-none focus:border-neutral-500 sm:w-56"
            >
                <option value="mine">Akun saya</option>
                <option value="all">Semua pengguna</option>
            </select>
        </div>
    );
}
