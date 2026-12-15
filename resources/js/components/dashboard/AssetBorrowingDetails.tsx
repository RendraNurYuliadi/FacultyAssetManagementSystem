import Icon from '../Icon';
import FallbackImage from '../FallbackImage';
import BorrowingRoadmap from './BorrowingRoadmap';
import StatusBadge from './StatusBadge';
import type { AssetBorrowingProgress } from '../../data/landing';

export default function AssetBorrowingDetails({
    progress,
    assetStatus,
}: {
    progress?: AssetBorrowingProgress[] | null;
    assetStatus: string;
}) {
    if (!progress?.length) return null;

    return (
        <div className="space-y-4">
            {progress.map((item, index) => (
                <section
                    key={`${item.code}-${index}`}
                    className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4 sm:p-5"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            {item.borrowerPhoto ? (
                                <FallbackImage
                                    src={item.borrowerPhoto}
                                    fallback="profile"
                                    alt={`Foto ${item.borrower}`}
                                    className="size-12 shrink-0 rounded-full object-cover"
                                />
                            ) : (
                                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                                    <Icon name="user" size={20} />
                                </span>
                            )}
                            <div className="min-w-0">
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                                    Peminjam
                                </p>
                                <p className="truncate text-sm font-bold text-neutral-900">
                                    {item.borrower || 'Data peminjam belum tersedia'}
                                </p>
                                <p className="truncate text-xs text-neutral-500">
                                    {[
                                        item.borrowerType,
                                        item.code || `Pengajuan ${index + 1}`,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </p>
                            </div>
                        </div>
                        <StatusBadge
                            status={item.approvalStatus || assetStatus}
                        />
                    </div>

                    {item.identity && (
                        <p className="mt-3 text-xs text-neutral-600">
                            Identitas peminjam:{' '}
                            <span className="font-semibold text-neutral-800">
                                {item.identity}
                            </span>
                        </p>
                    )}
                    <p className="mt-2 text-xs text-neutral-600">
                        Jumlah dipinjam:{' '}
                        <span className="font-semibold text-neutral-800">
                            {item.quantity} unit
                        </span>
                    </p>

                    <div className="mt-4">
                        <BorrowingRoadmap
                            status={item.approvalStatus || assetStatus}
                            submittedAt={item.submittedAt}
                            start={item.borrowDate}
                            startTime={item.startTime}
                            returnDate={item.returnDate}
                            endTime={item.endTime}
                        />
                    </div>
                </section>
            ))}
        </div>
    );
}
