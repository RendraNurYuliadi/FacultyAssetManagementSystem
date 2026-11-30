import 'server-only';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { SessionUser } from './auth';

export type RequestActivityContext = {
    path: string;
    method: string;
    user: SessionUser | null;
    resolved: boolean;
};

const requestActivity = new AsyncLocalStorage<RequestActivityContext>();

export function getRequestActivityContext() {
    return requestActivity.getStore();
}

export function runWithRequestActivity<T>(
    context: RequestActivityContext,
    callback: () => Promise<T>,
) {
    return requestActivity.run(context, callback);
}
