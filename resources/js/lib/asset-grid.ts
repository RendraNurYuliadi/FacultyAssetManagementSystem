export function getAdaptiveAssetGridClass(cardCount: number): string {
    if (cardCount <= 2) {
        return 'grid-cols-1 sm:grid-cols-2';
    }

    if (cardCount === 3) {
        return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
    }

    if (cardCount === 4) {
        return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
    }

    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';
}

export function getAdaptiveAssetCardClass(cardCount: number): string {
    return cardCount > 0 && cardCount <= 2 ? 'max-w-md' : '';
}
