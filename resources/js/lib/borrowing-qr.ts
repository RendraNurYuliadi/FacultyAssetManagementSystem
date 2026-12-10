export const BORROWING_QR_PREFIX = 'FAMS-BORROWING:';

export function borrowingQrPayload(borrowingId: string) {
    return `${BORROWING_QR_PREFIX}${borrowingId}`;
}
