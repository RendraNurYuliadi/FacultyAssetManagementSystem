import FallbackImage from '../FallbackImage';
import Icon from '../Icon';
import type { LandingArticle } from '../../types/landing-content';

type Props = {
    article: LandingArticle;
    number: number;
    onClick: () => void;
    className?: string;
};

export default function LandingArticleCard({
    article,
    number,
    onClick,
    className = '',
}: Props) {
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
                <span className="absolute top-5 left-5 flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-black/20 text-sm font-semibold text-white backdrop-blur-md">
                    {String(number).padStart(2, '0')}
                </span>
                <span className="absolute top-5 right-5 rounded-full border border-white/40 bg-white/95 px-3.5 py-2 text-[10px] font-bold tracking-[0.12em] text-[#EA580C] shadow-sm backdrop-blur-md">
                    {article.category}
                </span>
                <div className="absolute right-6 bottom-6 left-6">
                    <div className="mb-3 flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                        <span className="text-[10px] font-semibold tracking-[0.18em] text-white/80">
                            FAMS INSIGHT
                        </span>
                    </div>
                    <h3 className="line-clamp-2 text-xl leading-snug font-bold text-white sm:text-2xl">
                        {article.title}
                    </h3>
                </div>
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-7">
                <p className="line-clamp-3 text-sm leading-7 text-gray-500">
                    {article.excerpt}
                </p>
                {(article.tags ?? []).length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                        {article.tags.map((tag) => (
                            <span
                                key={tag}
                                className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-medium text-orange-800"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>
                )}
                <div className="mt-auto pt-7">
                    <div className="flex items-center justify-between border-t border-orange-100 pt-5">
                        <span className="text-xs font-semibold tracking-wide text-[#171717] transition-colors duration-300 group-hover:text-[#EA580C]">
                            Jelajahi artikel
                        </span>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0E3] text-[#EA580C] transition-all duration-300 group-hover:rotate-[-45deg] group-hover:bg-[#F97316] group-hover:text-white">
                            <Icon name="arrow-up-right" size={19} />
                        </span>
                    </div>
                </div>
            </div>
            <div className="absolute bottom-0 left-0 h-1 w-0 bg-[#F97316] transition-all duration-500 group-hover:w-full" />
        </button>
    );
}
