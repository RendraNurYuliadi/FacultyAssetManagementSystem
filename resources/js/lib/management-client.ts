type MutationFeedback = {
    id: string;
    severity: 'success' | 'error';
    message: string;
};

const recentFeedback = new Map<string, number>();

function getMutationMessage(method: string, url: string, succeeded: boolean) {
    const path = url.split('?')[0].replace(/\/+$/, '');
    const isAction =
        /\/(approval|inspection|release|read-all|rfid)(\/|$)/i.test(path);
    const isSubmission =
        path === '/api/borrowings' ||
        path === '/api/complaints' ||
        path === '/api/returns';

    if (!succeeded) {
        if (method === 'DELETE') return 'Data gagal dihapus. Silakan coba lagi.';
        if (isAction) return 'Tindakan gagal diproses. Silakan coba lagi.';
        if (isSubmission) return 'Pengajuan gagal dikirim. Silakan coba lagi.';
        return 'Perubahan gagal disimpan. Silakan coba lagi.';
    }

    if (method === 'DELETE') return 'Data berhasil dihapus.';
    if (isAction) return 'Tindakan berhasil diproses.';
    if (isSubmission) return 'Pengajuan berhasil dikirim.';
    if (method === 'POST') return 'Data berhasil ditambahkan.';
    return 'Perubahan berhasil disimpan.';
}

export function publishMutationFeedback(
    method: string,
    url: string,
    succeeded: boolean,
) {
    if (typeof window === 'undefined') return;

    const normalizedMethod = method.toUpperCase();
    if (normalizedMethod === 'GET' || normalizedMethod === 'HEAD') return;

    const now = Date.now();
    const key = `${normalizedMethod}:${url.split('?')[0]}:${succeeded}`;
    const lastPublished = recentFeedback.get(key);
    if (lastPublished !== undefined && now - lastPublished < 1200) return;
    recentFeedback.set(key, now);

    for (const [recentKey, timestamp] of recentFeedback) {
        if (now - timestamp > 10_000) recentFeedback.delete(recentKey);
    }

    const feedback: MutationFeedback = {
        id: `${now}-${Math.random().toString(36).slice(2)}`,
        severity: succeeded ? 'success' : 'error',
        message: getMutationMessage(normalizedMethod, url, succeeded),
    };
    window.dispatchEvent(
        new CustomEvent<MutationFeedback>('fams:mutation-feedback', {
            detail: feedback,
        }),
    );
}

export async function managementRequest<T>(
    url: string,
    init: RequestInit = {},
): Promise<T> {
    const method = (init.method ?? 'GET').toUpperCase();
    const isMutation = method !== 'GET' && method !== 'HEAD';
    let feedbackPublished = false;

    try {
        const response = await fetch(url, {
            cache: 'no-store',
            ...init,
        });
        const payload: unknown = await response.json().catch(() => null);

        if (!response.ok) {
            if (isMutation) {
                publishMutationFeedback(method, url, false);
                feedbackPublished = true;
            }
            const message =
                typeof payload === 'object' &&
                payload !== null &&
                'message' in payload &&
                typeof payload.message === 'string'
                    ? payload.message
                    : 'Permintaan gagal. Silakan coba lagi.';
            throw new Error(message);
        }
        if (payload === null) {
            if (isMutation) {
                publishMutationFeedback(method, url, false);
                feedbackPublished = true;
            }
            throw new Error('Respons server tidak dapat dibaca.');
        }

        if (isMutation) {
            publishMutationFeedback(method, url, true);
            feedbackPublished = true;
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('fams:data-changed'));
            }
        }
        return payload as T;
    } catch (error) {
        if (isMutation && !feedbackPublished) {
            publishMutationFeedback(method, url, false);
        }
        throw error;
    }
}

export function managementErrorMessage(error: unknown) {
    return error instanceof Error
        ? error.message
        : 'Terjadi kesalahan. Silakan coba lagi.';
}
