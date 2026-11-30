'use client';

import { useEffect, useState } from 'react';
import Icon from '../Icon';

type MutationFeedback = {
    id: string;
    severity: 'success' | 'error';
    message: string;
};

const styles = {
    success: {
        container: 'border-emerald-200 bg-white text-emerald-950',
        icon: 'bg-emerald-100 text-emerald-700',
        indicator: 'bg-emerald-500',
    },
    error: {
        container: 'border-rose-200 bg-white text-rose-950',
        icon: 'bg-rose-100 text-rose-700',
        indicator: 'bg-rose-500',
    },
};

export default function MutationToasts() {
    const [toasts, setToasts] = useState<MutationFeedback[]>([]);

    useEffect(() => {
        const timers = new Map<string, number>();

        function handleFeedback(event: Event) {
            const feedback = (event as CustomEvent<MutationFeedback>).detail;
            if (!feedback) return;

            setToasts((current) => [
                ...current.filter(
                    (toast) =>
                        toast.message !== feedback.message ||
                        toast.severity !== feedback.severity,
                ),
                feedback,
            ]);

            const previousTimer = timers.get(feedback.id);
            if (previousTimer) window.clearTimeout(previousTimer);
            timers.set(
                feedback.id,
                window.setTimeout(() => {
                    setToasts((current) =>
                        current.filter((toast) => toast.id !== feedback.id),
                    );
                    timers.delete(feedback.id);
                }, 5000),
            );
        }

        window.addEventListener('fams:mutation-feedback', handleFeedback);
        return () => {
            window.removeEventListener('fams:mutation-feedback', handleFeedback);
            timers.forEach((timer) => window.clearTimeout(timer));
        };
    }, []);

    if (toasts.length === 0) return null;

    return (
        <div
            aria-label="Pemberitahuan tindakan"
            className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3 sm:right-6 sm:top-6"
        >
            {toasts.map((toast) => {
                const color = styles[toast.severity];

                return (
                    <div
                        key={toast.id}
                        role={toast.severity === 'error' ? 'alert' : 'status'}
                        className={`mutation-toast pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-2xl border p-4 shadow-xl shadow-black/10 ${color.container}`}
                    >
                        <span
                            className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${color.icon}`}
                        >
                            <Icon
                                name={
                                    toast.severity === 'success'
                                        ? 'check-circle'
                                        : 'alert-circle'
                                }
                                size={20}
                            />
                        </span>
                        <p className="min-w-0 flex-1 text-sm font-medium">
                            {toast.message}
                        </p>
                        <button
                            type="button"
                            aria-label="Tutup pemberitahuan"
                            onClick={() =>
                                setToasts((current) =>
                                    current.filter(
                                        (item) => item.id !== toast.id,
                                    ),
                                )
                            }
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                        >
                            <Icon name="close" size={16} />
                        </button>
                        <span
                            className={`absolute inset-x-0 bottom-0 h-0.5 ${color.indicator}`}
                        />
                    </div>
                );
            })}
        </div>
    );
}
