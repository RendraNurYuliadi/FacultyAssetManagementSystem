import FallbackImage from '../FallbackImage';
import Icon from '../Icon';
import type { LandingArticle } from '../../types/landing-content';

type Props = {
    article: LandingArticle;
    number: number;
    onClick: () => void;
    className?: string;
    variant?: 'overlay' | 'stacked';
};

export default function LandingArticleCard({
    article,
    number,
    onClick,
    className = '',
    variant = 'overlay',
}: Props) {
    const stacked = variant === 'stacked';
    const coverImage = article.images[article.coverImageIndex];

    return (
        <button
            type="button"
            onClick={onClick}
            className={`group relative flex flex-col overflow-hidden rounded-2xl border border-orange-100/80 bg-white text-left shadow-[0_8px_30px_rgba(23,23,23,0.05)] transition-all duration-500 hover:-translate-y-2 hover:border-orange-300 hover:shadow-[0_22px_45px_rgba(234,88,12,0.13)] ${className}`}
        >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FFF0E3]">
                <FallbackImage
                    src={coverImage}
                    fallback="content"
                    alt={article.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/10 transition-opacity duration-500 group-hover:from-black/65" />
                <span
                    className={`absolute top-3 left-3 flex size-7 items-center justify-center rounded-lg border border-white/30 bg-black/20 text-[10px] font-semibold text-white backdrop-blur-md ${
                        stacked ? '' : 'md:top-5 md:left-5 md:size-10 md:rounded-xl md:text-sm'
                    }`}
                >
                    {String(number).padStart(2, '0')}
                </span>
                <span
                    className={`absolute top-3 right-3 rounded-full border border-white/40 bg-white/95 px-2 py-1 text-[8px] leading-3 font-bold tracking-[0.08em] text-[#EA580C] shadow-sm backdrop-blur-md ${
                        stacked ? '' : 'md:top-5 md:right-5 md:px-3.5 md:py-2 md:text-[10px] md:tracking-[0.12em]'
                    }`}
                >
                    {article.category}
                </span>
                <div className="absolute right-6 bottom-6 left-6">
                    <div className="mb-3 flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                        <span className="text-[10px] font-semibold tracking-[0.18em] text-white/80">
                            FAMS INSIGHT
                        </span>
                    </div>
                    {!stacked && (
                        <h3 className="hidden line-clamp-2 text-xl leading-snug font-bold text-white md:block">
                            {article.title}
                        </h3>
                    )}
                </div>
            </div>

            <div
                className={`flex flex-1 flex-col p-4 ${stacked ? '' : 'md:p-7'}`}
            >
                <h3
                    className={`mb-2 line-clamp-2 text-sm leading-5 font-semibold text-neutral-900 ${
                        stacked ? '' : 'md:hidden'
                    }`}
                >
                    {article.title}
                </h3>
                <p
                    className={`line-clamp-3 text-[0.6875rem] leading-5 text-gray-500 ${
                        stacked ? '' : 'md:text-sm md:leading-7'
                    }`}
                >
                    {article.excerpt}
                </p>
                {(article.tags ?? []).length > 0 && (
                    <div className="mt-4">
                        {stacked ? (
                            <div className="flex flex-wrap gap-1.5">
                                <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-medium text-orange-800">
                                    {article.tags[0]}
                                </span>
                                {article.tags.length > 1 && (
                                    <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-medium text-orange-800">
                                        +{article.tags.length - 1}
                                    </span>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="flex flex-wrap gap-1.5 md:hidden">
                                    <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-medium text-orange-800">
                                        {article.tags[0]}
                                    </span>
                                    {article.tags.length > 1 && (
                                        <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-medium text-orange-800">
                                            +{article.tags.length - 1}
                                        </span>
                                    )}
                                </div>
                                <div className="hidden flex-wrap gap-1.5 md:flex">
                                    {article.tags.map((tag) => (
                                        <span
                                            key={tag}
                                            className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-medium text-orange-800"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
            <div className="absolute bottom-0 left-0 h-1 w-0 bg-[#F97316] transition-all duration-500 group-hover:w-full" />
            <span className="absolute right-6 bottom-6 flex size-9 items-center justify-center rounded-full bg-white text-[#EA580C] opacity-0 shadow-sm transition-all duration-300 group-hover:opacity-100">
                <Icon name="arrow-right" size={16} />
            </span>
        </button>
    );
}
