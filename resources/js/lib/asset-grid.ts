export function getAdaptiveAssetGridClass(cardCount: number): string {
    if (cardCount <= 2) {
        return 'grid-cols-1 justify-items-center sm:grid-cols-2';
    }

    if (cardCount === 3) {
        return 'grid-cols-1 justify-items-center sm:grid-cols-2 lg:grid-cols-3';
    }

    if (cardCount === 4) {
        return 'grid-cols-1 justify-items-center sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
    }

    return 'grid-cols-1 justify-items-center sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';
}

export function getAdaptiveAssetCardClass(_cardCount: number): string {
    return 'w-full max-w-md justify-self-center';
}
