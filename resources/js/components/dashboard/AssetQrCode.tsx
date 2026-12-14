import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Icon from '../Icon';

type Props = {
    code: string;
};

export default function AssetQrCode({ code }: Props) {
    const [dataUrl, setDataUrl] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        const url = `${window.location.origin}/aset/${encodeURIComponent(code)}`;

        QRCode.toDataURL(url, {
            width: 320,
            margin: 2,
            color: {
                dark: '#171717',
                light: '#FFFFFF',
            },
        })
            .then((value) => {
                if (active) setDataUrl(value);
            })
            .catch(() => {
                if (active) setError('QR aset tidak dapat dibuat.');
            });

        return () => {
            active = false;
        };
    }, [code]);

    function printQr() {
        if (!dataUrl) return;
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;
        printWindow.opener = null;
        printWindow.document.write(`
            <!doctype html>
            <html>
                <head>
                    <title>QR ${code}</title>
                    <style>
                        body { margin: 0; display: grid; place-items: center; min-height: 100vh; font-family: 'Poppins', sans-serif; color: #171717; }
                        main { text-align: center; }
                        img { width: 280px; height: 280px; border: 1px solid #d4d4d4; padding: 16px; }
                        h1 { margin: 18px 0 6px; font-size: 20px; }
                        p { margin: 0; font-size: 12px; color: #525252; }
                    </style>
                </head>
                <body>
                    <main>
                        <img src="${dataUrl}" alt="QR aset ${code}" />
                        <h1>${code}</h1>
                        <p>Faculty Asset Management System</p>
                    </main>
                    <script>window.onload = () => { window.print(); window.close(); };</script>
                </body>
            </html>
        `);
        printWindow.document.close();
    }

    return (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold text-neutral-900">
                        QR Aset
                    </p>
                    <p className="mt-1 text-[10px] text-neutral-500">
                        Scan untuk membuka detail aset publik.
                    </p>
                </div>
                <button
                    type="button"
                    disabled={!dataUrl}
                    onClick={printQr}
                    className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50"
                >
                    <Icon name="image" size={14} />
                    Cetak QR
                </button>
            </div>
            <div className="mt-4 flex justify-center rounded-xl border border-neutral-200 bg-white p-3">
                {dataUrl ? (
                    <img
                        src={dataUrl}
                        alt={`QR aset ${code}`}
                        className="h-40 w-40"
                    />
                ) : (
                    <p className="py-16 text-xs text-neutral-500">
                        {error || 'Membuat QR aset...'}
                    </p>
                )}
            </div>
        </div>
    );
}
