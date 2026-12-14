export function showMutationFeedback(
    severity: 'success' | 'warning' | 'error' | 'info',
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
