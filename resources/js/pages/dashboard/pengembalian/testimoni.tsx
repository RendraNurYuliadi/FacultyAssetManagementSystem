import { useState, type FormEvent } from 'react';
import { Head, usePage } from '@/lib/next-compat';
import DashboardLayout from '../../../components/layouts/DashboardLayout';
import Icon from '../../../components/Icon';
import { showMutationFeedback } from '../../../lib/mutation-feedback';
import {
    managementErrorMessage,
    managementRequest,
} from '../../../lib/management-client';

type TestimonialForm = {
    name: string;
    position: string;
    institution: string;
    quote: string;
};

type PageProps = {
    auth: {
        user: {
            name: string;
            email: string;
        } | null;
    };
};

const inputClass =
    'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100';

export default function TestimonialSubmission() {
    const { props } = usePage<PageProps>();
    const user = props.auth.user;
    const [form, setForm] = useState<TestimonialForm>({
        name: user?.name ?? '',
        position: '',
        institution: '',
        quote: '',
    });
    const [confirmationOpen, setConfirmationOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');

    function update<K extends keyof TestimonialForm>(
        key: K,
        value: TestimonialForm[K],
    ) {
        setForm((current) => ({ ...current, [key]: value }));
        setError('');
    }

    function requestConfirmation(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        setConfirmationOpen(true);
    }

    async function sendTestimonial() {
        setSubmitting(true);
        setError('');
        try {
            await managementRequest('/api/testimonials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            setConfirmationOpen(false);
            setSubmitted(true);
            showMutationFeedback(
                'success',
                'Testimoni berhasil dikirim untuk ditinjau.',
            );
        } catch (requestError: unknown) {
            const message = managementErrorMessage(requestError);
            setError(message);
            showMutationFeedback('error', message);
        } finally {
            setSubmitting(false);
        }
    }

    function submitAnother() {
        setForm({
            name: user?.name ?? '',
            position: '',
            institution: '',
            quote: '',
        });
        setSubmitted(false);
        setError('');
    }

    return (
        <DashboardLayout>
            <Head title="Kirim Testimoni | FAMS" />
            <div className="mx-auto max-w-4xl space-y-6 pb-8">
                <section className="relative isolate overflow-hidden rounded-2xl bg-charcoal-900 p-6 text-white sm:p-8">
                    <div className="absolute -right-10 -top-20 -z-10 size-64 rounded-full border border-white/10" />
                    <div className="absolute right-24 -bottom-28 -z-10 size-64 rounded-full bg-primary-500/20 blur-3xl" />
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-300">
                        Pengembalian
                    </p>
                    <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
                        Bagikan Testimoni
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
                        Ceritakan pengalaman Anda menggunakan fasilitas atau
                        layanan FAMS. Testimoni akan ditinjau pengelola sebelum
                        dipilih untuk tampil di halaman utama.
                    </p>
                </section>

                {submitted ? (
                    <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
                        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-600 text-white">
                            <Icon name="check" size={26} />
                        </span>
                        <h2 className="mt-4 text-xl font-bold text-neutral-900">
                            Testimoni terkirim
                        </h2>
                        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-neutral-600">
                            Terima kasih sudah berbagi. Pengelola akan meninjau
                            testimoni Anda. Testimoni tidak langsung tampil di
                            landing page.
                        </p>
                        <button
                            type="button"
                            onClick={submitAnother}
                            className="mt-6 rounded-xl bg-charcoal-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-charcoal-700"
                        >
                            Kirim testimoni lain
                        </button>
                    </section>
                ) : (
                    <form
                        onSubmit={requestConfirmation}
                        className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7"
                    >
                        <div className="flex items-start gap-3 rounded-xl border border-orange-100 bg-orange-50/70 p-4">
                            <Icon
                                name="info"
                                size={18}
                                className="mt-0.5 shrink-0 text-orange-700"
                            />
                            <p className="text-sm leading-6 text-orange-950">
                                Form ini hanya untuk mengirim testimoni. Anda
                                tidak dapat melihat kiriman pengguna lain.
                                Identitas akun Anda dicatat untuk keperluan
                                verifikasi pengelola.
                            </p>
                        </div>
                        {error && (
                            <p
                                role="alert"
                                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                            >
                                {error}
                            </p>
                        )}
                        <div className="grid gap-5 sm:grid-cols-2">
                            <label className="space-y-2">
                                <span className="text-sm font-semibold text-neutral-700">
                                    Nama yang ditampilkan
                                </span>
                                <input
                                    required
                                    minLength={2}
                                    maxLength={100}
                                    value={form.name}
                                    onChange={(event) =>
                                        update('name', event.target.value)
                                    }
                                    className={inputClass}
                                />
                            </label>
                            <label className="space-y-2">
                                <span className="text-sm font-semibold text-neutral-700">
                                    Jabatan / peran
                                    <span className="ml-1 font-normal text-neutral-400">
                                        (opsional)
                                    </span>
                                </span>
                                <input
                                    maxLength={100}
                                    value={form.position}
                                    onChange={(event) =>
                                        update('position', event.target.value)
                                    }
                                    placeholder="Contoh: Mahasiswa"
                                    className={inputClass}
                                />
                            </label>
                        </div>
                        <label className="block space-y-2">
                            <span className="text-sm font-semibold text-neutral-700">
                                Fakultas / organisasi
                                <span className="ml-1 font-normal text-neutral-400">
                                    (opsional)
                                </span>
                            </span>
                            <input
                                maxLength={150}
                                value={form.institution}
                                onChange={(event) =>
                                    update('institution', event.target.value)
                                }
                                placeholder="Contoh: Fakultas Teknik"
                                className={inputClass}
                            />
                        </label>
                        <label className="block space-y-2">
                            <span className="text-sm font-semibold text-neutral-700">
                                Testimoni
                            </span>
                            <textarea
                                required
                                minLength={10}
                                maxLength={1200}
                                rows={6}
                                value={form.quote}
                                onChange={(event) =>
                                    update('quote', event.target.value)
                                }
                                placeholder="Ceritakan pengalaman Anda dengan jujur dan jelas."
                                className={`${inputClass} resize-y`}
                            />
                            <span className="block text-right text-xs text-neutral-500">
                                {form.quote.length}/1.200 karakter
                            </span>
                        </label>
                        <div className="flex flex-col-reverse gap-3 border-t border-neutral-100 pt-5 sm:flex-row sm:justify-end">
                            <button
                                type="submit"
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
                            >
                                <Icon name="send" size={16} />
                                Tinjau sebelum kirim
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {confirmationOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4">
                    <section
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="testimonial-confirm-title"
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="border-b border-neutral-100 p-5 sm:p-6">
                            <h2
                                id="testimonial-confirm-title"
                                className="text-xl font-bold text-neutral-900"
                            >
                                Periksa testimoni Anda
                            </h2>
                            <p className="mt-1 text-sm leading-6 text-neutral-500">
                                Pastikan nama dan isi testimoni sudah benar.
                                Setelah dikirim, pengelola akan meninjau
                                kiriman ini.
                            </p>
                        </div>
                        <div className="space-y-4 p-5 sm:p-6">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                                        Nama
                                    </p>
                                    <p className="mt-1 font-medium text-neutral-900">
                                        {form.name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                                        Jabatan / peran
                                    </p>
                                    <p className="mt-1 font-medium text-neutral-900">
                                        {form.position || 'Tidak diisi'}
                                    </p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                                        Fakultas / organisasi
                                    </p>
                                    <p className="mt-1 font-medium text-neutral-900">
                                        {form.institution || 'Tidak diisi'}
                                    </p>
                                </div>
                            </div>
                            <blockquote className="rounded-xl bg-neutral-50 p-4 text-sm leading-7 text-neutral-700">
                                “{form.quote}”
                            </blockquote>
                            <p className="text-xs leading-5 text-neutral-500">
                                Akun pengirim: {user?.name} ({user?.email})
                            </p>
                        </div>
                        <div className="flex flex-col-reverse gap-3 border-t border-neutral-100 p-5 sm:flex-row sm:justify-end sm:p-6">
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => setConfirmationOpen(false)}
                                className="rounded-xl border border-neutral-200 px-5 py-3 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                            >
                                Kembali mengedit
                            </button>
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => void sendTestimonial()}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
                            >
                                <Icon name="send" size={16} />
                                {submitting ? 'Mengirim...' : 'Kirim testimoni'}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </DashboardLayout>
    );
}
