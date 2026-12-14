import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import Icon from '../Icon';
import { borrowingQrPayload } from '../../lib/borrowing-qr';

type Props = {
    borrowingId: string;
    borrowingCode: string;
};

export default function BorrowingQrCode({
    borrowingId,
    borrowingCode,
}: Props) {
    const [dataUrl, setDataUrl] = useState('');
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');
    const [open, setOpen] = useState(false);

    useEffect(() => {
        let active = true;
        setDataUrl('');
        setError('');

        QRCode.toDataURL(borrowingQrPayload(borrowingId), {
            width: 320,
            margin: 3,
            errorCorrectionLevel: 'M',
            color: { dark: '#171717', light: '#FFFFFF' },
        })
            .then((value) => {
                if (active) setDataUrl(value);
            })
            .catch(() => {
                if (active) setError('QR peminjaman tidak dapat dibuat.');
            });

        return () => {
            active = false;
        };
    }, [borrowingId]);

    function downloadPng() {
        if (!dataUrl) return;
        setActionError('');
        const anchor = document.createElement('a');
        const fileCode = borrowingCode.replace(/[^a-zA-Z0-9_-]/g, '-');
        anchor.href = dataUrl;
        anchor.download = `QR-${fileCode}.png`;
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
    }

    function printPdf() {
        if (!dataUrl) return;
        setActionError('');
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            setActionError(
                'Izinkan pop-up untuk mencetak atau menyimpan QR sebagai PDF.',
            );
            return;
        }

        printWindow.opener = null;
        const printDocument = printWindow.document;
        printDocument.title = `QR Peminjaman ${borrowingCode}`;
        const style = printDocument.createElement('style');
        style.textContent = `
            @page { size: A4; margin: 20mm; }
            body { margin: 0; color: #171717; font-family: 'Poppins', sans-serif; }
            main { min-height: calc(100vh - 40mm); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
            img { width: 280px; height: 280px; border: 1px solid #d4d4d4; padding: 16px; }
            h1 { margin: 20px 0 6px; font-size: 20px; }
            p { margin: 0; color: #525252; font-size: 12px; }
        `;
        printDocument.head.append(style);

        const main = printDocument.createElement('main');
        const image = printDocument.createElement('img');
        image.src = dataUrl;
        image.alt = `QR peminjaman ${borrowingCode}`;
        const heading = printDocument.createElement('h1');
        heading.textContent = borrowingCode;
        const caption = printDocument.createElement('p');
        caption.textContent = 'Faculty Asset Management System';
        main.append(image, heading, caption);
        printDocument.body.replaceChildren(main);

        image.onload = () => {
            printWindow.addEventListener(
                'afterprint',
                () => printWindow.close(),
                { once: true },
            );
            printWindow.focus();
            printWindow.print();
        };
        image.onerror = () => {
            setActionError('QR peminjaman gagal disiapkan untuk dicetak.');
            printWindow.close();
        };
    }

    return (
        <>
            <button
                type="button"
                onClick={() => {
                    setActionError('');
                    setOpen(true);
                }}
                disabled={!dataUrl}
                aria-label={`Tampilkan QR peminjaman ${borrowingCode}`}
                title={error || `Tampilkan QR ${borrowingCode}`}
                className="borrowing-qr-trigger inline-flex size-12 shrink-0 items-center justify-center rounded-lg border border-primary-200 bg-primary-50 p-1 transition hover:border-primary-300 hover:bg-primary-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {dataUrl ? (
                    <img
                        src={dataUrl}
                        alt=""
                        className="size-10 aspect-square shrink-0 rounded border border-neutral-200 bg-white p-0.5 object-contain"
                    />
                ) : (
                    <Icon name="qr-code" size={20} />
                )}
            </button>

            {open &&
                dataUrl &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[160] flex items-center justify-center bg-neutral-950/55 p-4 backdrop-blur-sm"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                setOpen(false);
                            }
                        }}
                    >
                        <section
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={`borrowing-qr-title-${borrowingId}`}
                            className="w-full max-w-sm overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
                        >
                            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 p-5">
                                <div>
                                    <h2
                                        id={`borrowing-qr-title-${borrowingId}`}
                                        className="text-base font-bold text-neutral-900"
                                    >
                                        QR Peminjaman
                                    </h2>
                                    <p className="mt-1 text-xs text-neutral-500">
                                        {borrowingCode}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    aria-label="Tutup QR peminjaman"
                                    className="flex size-9 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
                                >
                                    <Icon name="close" size={17} />
                                </button>
                            </div>
                            <div className="space-y-3 p-5 text-center">
                                <img
                                    src={dataUrl}
                                    alt={`QR peminjaman ${borrowingCode}`}
                                    className="mx-auto size-64 rounded-xl border border-neutral-200 bg-white p-3"
                                />
                                <p className="text-xs leading-5 text-neutral-600">
                                    Tunjukkan QR ini pada menu Proses QR
                                    Peminjaman.
                                    QR yang sama digunakan untuk penyerahan
                                    setelah disetujui dan pengembalian setelah
                                    diajukan serta diperiksa.
                                </p>
                                {actionError && (
                                    <p
                                        role="alert"
                                        className="text-left text-xs text-red-700"
                                    >
                                        {actionError}
                                    </p>
                                )}
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={printPdf}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-500 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-600"
                                    >
                                        <Icon name="file-text" size={15} />
                                        Cetak PDF
                                    </button>
                                    <button
                                        type="button"
                                        onClick={downloadPng}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
                                    >
                                        <Icon name="download" size={15} />
                                        Unduh PNG
                                    </button>
                                </div>
                            </div>
                        </section>
                    </div>,
                    document.body,
                )}
        </>
    );
}
