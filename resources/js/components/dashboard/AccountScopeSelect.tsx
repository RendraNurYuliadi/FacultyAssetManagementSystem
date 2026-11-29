import Icon from '../Icon';

type AccountScopeSelectProps = {
    value: 'mine' | 'all';
    onChange: (value: 'mine' | 'all') => void;
};

export default function AccountScopeSelect({
    value,
    onChange,
}: AccountScopeSelectProps) {
    return (
        <div className="relative">
            <Icon
                name={value === 'all' ? 'users' : 'user'}
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-neutral-500"
            />
            <select
                aria-label="Pilih cakupan data"
                value={value}
                onChange={(event) =>
                    onChange(event.target.value === 'all' ? 'all' : 'mine')
                }
                className="w-full rounded-xl border border-neutral-200 bg-white py-3 pr-3.5 text-sm text-neutral-700 outline-none focus:border-neutral-500 sm:w-56"
                style={{ paddingLeft: '2.5rem' }}
            >
                <option value="mine">Akun saya</option>
                <option value="all">Semua pengguna</option>
            </select>
        </div>
    );
}
