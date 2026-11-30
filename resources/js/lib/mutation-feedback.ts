export function showMutationFeedback(
    severity: 'success' | 'error',
    message: string,
) {
    window.dispatchEvent(
        new CustomEvent('fams:mutation-feedback', {
            detail: {
                id: crypto.randomUUID(),
                severity,
                message,
            },
        }),
    );
}
