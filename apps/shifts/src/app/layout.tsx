import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { DriverIdentityProvider } from '@/components/driver-identity';
import { CookieConsent } from '@/components/cookie-consent';
import './globals.css';

const ADSENSE_CLIENT = 'ca-pub-1078922449121801';

const fontSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'BisiCab Vardiya',
  description: 'BisiCab sürücü aylık mesai çizelgesi — isminizi yazın, vardiyalarınızı görün',
  other: {
    'google-adsense-account': ADSENSE_CLIENT,
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={fontSans.variable}>
      <head>
        {/* Google AdSense: site doğrulama + otomatik reklamlar */}
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          crossOrigin="anonymous"
        />
      </head>
      <body className="font-sans">
        <DriverIdentityProvider>{children}</DriverIdentityProvider>
        <CookieConsent />
      </body>
    </html>
  );
}
