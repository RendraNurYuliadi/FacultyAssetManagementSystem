import { useState, type FormEvent } from 'react';
import SectionHeading from '../components/SectionHeading';
import Icon from '../components/Icon';
import {
    managementErrorMessage,
    managementRequest,
} from '../lib/management-client';
import { showMutationFeedback } from '../lib/mutation-feedback';

export default function EmailSubscriptionSection() {
    const [email, setEmail] = useState('');
    const [consent, setConsent] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    async function subscribe(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSubmitting(true);
        setMessage('');
        setError('');
        try {
            const result = await managementRequest<{ message: string }>(
                '/api/subscriptions',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, consent }),
                },
            );
            setMessage(result.message);
            setEmail('');
            setConsent(false);
            showMutationFeedback('success', result.message);
        } catch (requestError: unknown) {
            const errorMessage = managementErrorMessage(requestError);
            setError(errorMessage);
            showMutationFeedback('error', errorMessage);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section
            id="email-subscription"
            className="landing-section relative isolate overflow-hidden bg-surface-warm px-space-lg py-space-section sm:py-space-section-lg lg:px-space-2xl"
        >
            <div className="pointer-events-none absolute -top-20 right-[8%] -z-10 size-72 rounded-full bg-orange-200/50 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -left-20 -z-10 size-80 rounded-full bg-white/80 blur-3xl" />
            <div className="mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-[1fr_1fr] lg:gap-16">
                <div>
                    <SectionHeading
                        eyebrow="Info FAMS"
                        title="Berlangganan informasi FAMS."
                        description="Daftarkan email agar tercatat sebagai penerima informasi dan pengumuman FAMS."
                        centered={false}
                    />
                    <div className="mt-7 flex items-center gap-3 text-sm text-neutral-600">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                            <Icon name="mail" size={19} />
                        </span>
                        <p>
                            Email hanya dikelola untuk informasi FAMS. Pengiriman
                            email massal memerlukan layanan email yang
                            dikonfigurasi.
                        </p>
                    </div>
                </div>

                <div className="rounded-3xl border border-orange-100 bg-white p-5 shadow-[0_12px_36px_rgba(124,45,18,0.07)] sm:p-8">
                    <div className="mb-6 flex items-start gap-4">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-charcoal-900 text-orange-300">
                            <Icon name="send" size={21} />
                        </span>
                        <div>
                            <h3 className="text-lg font-bold text-neutral-900">
                                Berlangganan email
                            </h3>
                            <p className="mt-1 text-sm leading-6 text-neutral-500">
                                Isi alamat email dan setujui penerimaan
                                informasi untuk mendaftar.
                            </p>
                        </div>
                    </div>

                    {message && (
                        <p
                            role="status"
                            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                        >
                            {message}
                        </p>
                    )}
                    {error && (
                        <p
                            role="alert"
                            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                        >
                            {error}
                        </p>
                    )}

                    <form onSubmit={subscribe} className="space-y-4">
                        <label className="block space-y-2">
                            <span className="text-sm font-semibold text-neutral-700">
                                Alamat email
                            </span>
                            <input
                                required
                                type="email"
                                autoComplete="email"
                                maxLength={254}
                                value={email}
                                onChange={(event) => {
                                    setEmail(event.target.value);
                                    setError('');
                                    setMessage('');
                                }}
                                placeholder="nama@email.com"
                                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-100"
                            />
                        </label>
                        <label className="flex items-start gap-3 rounded-xl bg-neutral-50 p-3.5">
                            <input
                                required
                                type="checkbox"
                                checked={consent}
                                onChange={(event) =>
                                    setConsent(event.target.checked)
                                }
                                className="mt-0.5 size-4 accent-orange-600"
                            />
                            <span className="text-xs leading-5 text-neutral-600">
                                Saya bersedia menerima informasi dan pembaruan
                                FAMS melalui email.
                            </span>
                        </label>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Icon name="send" size={16} />
                            {submitting
                                ? 'Mendaftarkan...'
                                : 'Daftar berlangganan'}
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
}
