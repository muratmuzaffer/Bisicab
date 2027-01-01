import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { DriverIdentityProvider } from '@/components/driver-identity';
import { SITE_URL } from '@/lib/public-pages';
import './globals.css';

const fontSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'BisiCab Vardiya',
  description: 'BisiCab sürücü aylık mesai çizelgesi',
  // Sürücü ve yönetim sayfaları aramada çıkmasın; tanıtım sayfaları bunu açar.
  robots: { index: false, follow: true },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={fontSans.variable}>
      <body className="font-sans">
        <DriverIdentityProvider>{children}</DriverIdentityProvider>
      </body>
    </html>
  );
}
