import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { DriverIdentityProvider } from '@/components/driver-identity';
import { NavFlagsProvider } from '@/components/nav-flags-provider';
import { ProfileHost } from '@/components/profile-host';
import { getNavFlags } from '@/lib/nav-flags-server';
import { readDriverSession } from '@/lib/driver-session';
import './globals.css';

const fontSans = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'BisiCab Vardiya',
  description: 'BisiCab sürücü aylık mesai çizelgesi — isminizi yazın, vardiyalarınızı görün',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initialFlags = await getNavFlags();
  const session = readDriverSession();
  const initialSession = session
    ? { driverName: session.driverName, phone: session.phone }
    : null;

  return (
    <html lang="tr" className={fontSans.variable}>
      <body className="font-sans">
        <DriverIdentityProvider initialSession={initialSession}>
          <NavFlagsProvider initialFlags={initialFlags}>
            {children}
            <ProfileHost />
          </NavFlagsProvider>
        </DriverIdentityProvider>
      </body>
    </html>
  );
}
