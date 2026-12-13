import Icon from '../Icon';
import FallbackImage from '../FallbackImage';
import BorrowingRoadmap from './BorrowingRoadmap';
import StatusBadge from './StatusBadge';
import type { AssetBorrowingProgress } from '../../data/landing';

export default function AssetBorrowingDetails({
    progress,
    assetStatus,
}: {
    progress?: AssetBorrowingProgress | null;
    assetStatus: string;
}) {
    return (
        <section className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    {progress?.borrowerPhoto ? (
                        <FallbackImage
                            src={progress.borrowerPhoto}
                            fallback="profile"
                            alt={`Foto ${progress.borrower}`}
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
                            {progress?.borrower || 'Data peminjam belum tersedia'}
                        </p>
                        <p className="truncate text-xs text-neutral-500">
                            {[progress?.borrowerType, progress?.code]
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                    </div>
                </div>
                <StatusBadge
                    status={progress?.approvalStatus || assetStatus}
                />
            </div>

            {progress?.identity && (
                <p className="mt-3 text-xs text-neutral-600">
                    Identitas peminjam:{' '}
                    <span className="font-semibold text-neutral-800">
                        {progress.identity}
                    </span>
                </p>
            )}

            <div className="mt-4">
                <BorrowingRoadmap
                    status={assetStatus}
                    submittedAt={progress?.submittedAt}
                    start={progress?.borrowDate ?? ''}
                    startTime={progress?.startTime}
                    returnDate={progress?.returnDate}
                    endTime={progress?.endTime}
                />
            </div>
        </section>
    );
}
