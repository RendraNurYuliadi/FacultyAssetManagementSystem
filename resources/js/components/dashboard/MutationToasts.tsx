'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../Icon';

type MutationFeedback = {
    id: string;
    severity: 'success' | 'warning' | 'error' | 'info';
    message: string;
};

type MutationToast = MutationFeedback & { remainingSeconds: number };
type ToastTimers = { interval: number; timeout: number };

const styles: Record<
    MutationFeedback['severity'],
    {
        container: string;
        icon: string;
        indicator: string;
        iconName: 'check-circle' | 'alert-circle' | 'info';
    }
> = {
    success: {
        container: 'border-emerald-200 bg-white text-emerald-950',
        icon: 'bg-emerald-100 text-emerald-700',
        indicator: 'bg-emerald-500',
        iconName: 'check-circle',
    },
    warning: {
        container: 'border-amber-200 bg-white text-amber-950',
        icon: 'bg-amber-100 text-amber-700',
        indicator: 'bg-amber-500',
        iconName: 'alert-circle',
    },
    error: {
        container: 'border-rose-200 bg-white text-rose-950',
        icon: 'bg-rose-100 text-rose-700',
        indicator: 'bg-rose-500',
        iconName: 'alert-circle',
    },
    info: {
        container: 'border-sky-200 bg-white text-sky-950',
        icon: 'bg-sky-100 text-sky-700',
        indicator: 'bg-sky-500',
        iconName: 'info',
    },
};

export default function MutationToasts() {
    const [toasts, setToasts] = useState<MutationToast[]>([]);
    const timers = useRef(new Map<string, ToastTimers>());

    const dismissToast = useCallback((id: string) => {
        const timer = timers.current.get(id);
        if (timer) {
            window.clearInterval(timer.interval);
            window.clearTimeout(timer.timeout);
            timers.current.delete(id);
        }
        setToasts((current) => current.filter((toast) => toast.id !== id));
    }, []);

    useEffect(() => {
        function handleFeedback(event: Event) {
            const feedback = (event as CustomEvent<MutationFeedback>).detail;
            if (!feedback) return;

            dismissToast(feedback.id);
            setToasts((current) => [
                ...current.filter(
                    (toast) =>
                        toast.message !== feedback.message ||
                        toast.severity !== feedback.severity,
                ),
                { ...feedback, remainingSeconds: 5 },
            ]);

            let remainingSeconds = 5;
            const interval = window.setInterval(() => {
                remainingSeconds -= 1;
                if (remainingSeconds > 0) {
                    setToasts((current) =>
                        current.map((toast) =>
                            toast.id === feedback.id
                                ? { ...toast, remainingSeconds }
                                : toast,
                        ),
                    );
                }
            }, 1000);
            const timeout = window.setTimeout(
                () => dismissToast(feedback.id),
                5000,
            );
            timers.current.set(feedback.id, { interval, timeout });
        }

        window.addEventListener('fams:mutation-feedback', handleFeedback);
        return () => {
            window.removeEventListener('fams:mutation-feedback', handleFeedback);
            timers.current.forEach(({ interval, timeout }) => {
                window.clearInterval(interval);
                window.clearTimeout(timeout);
            });
            timers.current.clear();
        };
    }, [dismissToast]);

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
                            <Icon name={color.iconName} size={20} />
                        </span>
                        <p className="min-w-0 flex-1 text-sm font-medium">
                            {toast.message}
                        </p>
                        <span
                            className="shrink-0 text-[11px] font-medium text-neutral-500"
                            title={`Tertutup otomatis dalam ${toast.remainingSeconds} detik`}
                            aria-label={`Tertutup otomatis dalam ${toast.remainingSeconds} detik`}
                        >
                            {toast.remainingSeconds}s
                        </span>
                        <button
                            type="button"
                            aria-label="Tutup pemberitahuan"
                            onClick={() => dismissToast(toast.id)}
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                        >
                            <Icon name="close" size={16} />
                        </button>
                        <span
                            className={`absolute bottom-0 left-0 h-0.5 transition-[width] duration-1000 ease-linear ${color.indicator}`}
                            style={{ width: `${toast.remainingSeconds * 20}%` }}
                        />
                    </div>
                );
            })}
        </div>
    );
}
