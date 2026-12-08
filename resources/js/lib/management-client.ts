type MutationFeedback = {
    id: string;
    severity: 'success' | 'error';
    message: string;
};

type ManagementRequestOptions = RequestInit & {
    cacheDurationMs?: number;
};

type CachedResponse = {
    expiresAt: number;
    value: unknown;
};

type InFlightRequest = {
    promise: Promise<unknown>;
};

const defaultCacheDurationMs = 30_000;
const responseCache = new Map<string, CachedResponse>();
const inFlightRequests = new Map<string, InFlightRequest>();
let cacheChangeListenerAttached = false;
let cacheGeneration = 0;

const recentFeedback = new Map<string, number>();

function invalidateManagementCache() {
    cacheGeneration += 1;
    responseCache.clear();
    inFlightRequests.clear();
}

function attachCacheInvalidationListener() {
    if (
        typeof window === 'undefined' ||
        cacheChangeListenerAttached
    ) {
        return;
    }

    window.addEventListener('fams:data-changed', invalidateManagementCache);
    cacheChangeListenerAttached = true;
}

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

async function performManagementRequest<T>(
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

export function managementRequest<T>(
    url: string,
    init: ManagementRequestOptions = {},
): Promise<T> {
    attachCacheInvalidationListener();

    const {
        cacheDurationMs = defaultCacheDurationMs,
        ...requestInit
    } = init;
    const method = (requestInit.method ?? 'GET').toUpperCase();
    const canCache =
        method === 'GET' &&
        cacheDurationMs > 0 &&
        !requestInit.signal &&
        !requestInit.body;

    if (!canCache) {
        return performManagementRequest<T>(url, requestInit);
    }

    const headers = new Headers(requestInit.headers);
    const headerKey = Array.from(headers.entries())
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([name, value]) => `${name}:${value}`)
        .join('|');
    const key = `${url}\n${requestInit.credentials ?? 'same-origin'}\n${headerKey}`;
    const cached = responseCache.get(key);
    const now = Date.now();

    if (cached && cached.expiresAt > now) {
        return Promise.resolve(cached.value as T);
    }
    if (cached) responseCache.delete(key);

    const inFlight = inFlightRequests.get(key);
    if (inFlight) return inFlight.promise as Promise<T>;

    const requestGeneration = cacheGeneration;
    const request = performManagementRequest<T>(url, requestInit).then(
        (value) => {
            if (cacheGeneration === requestGeneration) {
                for (const [cachedKey, entry] of responseCache) {
                    if (entry.expiresAt <= Date.now()) {
                        responseCache.delete(cachedKey);
                    }
                }
                if (responseCache.size >= 100 && !responseCache.has(key)) {
                    const oldestKey = responseCache.keys().next().value;
                    if (oldestKey) responseCache.delete(oldestKey);
                }
                responseCache.set(key, {
                    value,
                    expiresAt: Date.now() + cacheDurationMs,
                });
            }
            return value;
        },
    );
    const trackedRequest: InFlightRequest = { promise: request };
    inFlightRequests.set(key, trackedRequest);

    const clearInFlightRequest = () => {
        if (inFlightRequests.get(key) === trackedRequest) {
            inFlightRequests.delete(key);
        }
    };
    void request.then(clearInFlightRequest, clearInFlightRequest);

    return request;
}

export function managementErrorMessage(error: unknown) {
    return error instanceof Error
        ? error.message
        : 'Terjadi kesalahan. Silakan coba lagi.';
}
