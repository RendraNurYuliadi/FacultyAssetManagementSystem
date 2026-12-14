import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import '../resources/css/app.css';

const poppins = Poppins({
    weight: ['400', '500', '600', '700', '800'],
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-poppins',
});

export const metadata: Metadata = {
    title: 'FAMS - NOVENTRA',
    description: 'Faculty Asset Management System',
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="id" className={poppins.variable}>
            <body>{children}</body>
        </html>
    );
}
