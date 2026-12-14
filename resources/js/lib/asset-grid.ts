export const CARD_GRID_PAGE_SIZE = 15;

export function getAdaptiveAssetGridClass(_cardCount: number): string {
    return 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';
}

export function getAdaptiveAssetCardClass(_cardCount: number): string {
    return 'w-full min-w-0 max-w-full justify-self-start mobile-icon-only-badges';
}
