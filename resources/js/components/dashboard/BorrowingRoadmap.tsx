import Icon from '../Icon';

type Props = {
    status: string;
    submittedAt?: string;
    start: string;
    startTime?: string;
    returnDate?: string;
    end?: string;
    endTime?: string;
};

function dateOnly(value: string | undefined) {
    const date = value?.slice(0, 10) ?? '';
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '';
}

function formatDate(value: string | undefined) {
    const date = dateOnly(value);
    if (!date) return 'Tanggal belum tersedia';
    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(`${date}T00:00:00`));
}

function localDateString(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function BorrowingRoadmap({
    status,
    submittedAt,
    start,
    startTime,
    returnDate,
    end,
    endTime,
}: Props) {
    const dueDate = dateOnly(returnDate) || dateOnly(end);
    const today = localDateString(new Date());
    const normalizedStatus = status.toLowerCase();
    const waitingForApproval =
        normalizedStatus.includes('menunggu') ||
        normalizedStatus === 'diproses peminjam';
    const returning =
        normalizedStatus === 'diproses pengembalian' ||
        normalizedStatus.includes('pengembalian');
    const activeStep = waitingForApproval
        ? 0
        : returning || (dueDate && today > dueDate)
          ? 2
          : 1;
    const steps = [
        ['Pengajuan', formatDate(submittedAt || start)],
        [
            'Berlangsung',
            `${formatDate(start)} · ${startTime || '--:--'}`,
        ],
        [
            'Pengembalian',
            `${formatDate(returnDate || end)} · ${endTime || '--:--'}`,
        ],
    ];

    return (
        <section className="rounded-xl border border-neutral-200 p-4">
            <h3 className="text-sm font-bold text-neutral-900">
                Perjalanan peminjaman
            </h3>
            <div className="mt-4 grid grid-cols-3 gap-2">
                {steps.map(([label, value], index) => {
                    const complete = index < activeStep;
                    const active = index === activeStep;
                    const emphasized = complete || active;

                    return (
                        <div
                            key={label}
                            className="relative min-w-0 text-center"
                        >
                            {index < steps.length - 1 && (
                                <span
                                    className={`absolute left-[62%] top-[9px] h-0.5 w-[76%] ${
                                        index < activeStep
                                            ? 'bg-orange-400'
                                            : 'bg-neutral-200'
                                    }`}
                                />
                            )}
                            <span
                                className={`relative z-10 mx-auto flex size-5 items-center justify-center rounded-full text-[9px] font-bold text-white ${
                                    emphasized
                                        ? 'bg-orange-600'
                                        : 'bg-neutral-300'
                                }`}
                            >
                                {complete ? (
                                    <Icon name="check" size={12} />
                                ) : (
                                    index + 1
                                )}
                            </span>
                            <p
                                className={`mt-2 text-[10px] font-bold ${
                                    emphasized
                                        ? 'text-neutral-900'
                                        : 'text-neutral-500'
                                }`}
                            >
                                {label}
                            </p>
                            <p className="mt-1 break-words text-[9px] leading-4 text-neutral-500">
                                {value}
                            </p>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
