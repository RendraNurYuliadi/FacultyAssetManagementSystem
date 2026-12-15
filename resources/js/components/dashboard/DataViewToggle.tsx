import Icon from '../Icon';

export type DataViewMode = 'table' | 'card';

export default function DataViewToggle({
    value,
    onChange,
}: {
    value: DataViewMode;
    onChange: (mode: DataViewMode) => void;
}) {
    return (
        <div
            role="group"
            aria-label="Pilih tampilan data"
            className="flex justify-end gap-1 border-b border-gray-100 px-4 py-3"
        >
            {(['table', 'card'] as const).map((mode) => (
                <button
                    key={mode}
                    type="button"
                    aria-pressed={value === mode}
                    onClick={() => onChange(mode)}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        value === mode
                            ? 'bg-gray-900 text-white'
                            : 'text-gray-500 hover:bg-gray-100'
                    }`}
                >
                    <Icon
                        name={mode === 'table' ? 'list-checks' : 'layers'}
                        size={14}
                    />
                    {mode === 'table' ? 'Tampilan Tabel' : 'Tampilan Kartu'}
                </button>
            ))}
        </div>
    );
}
