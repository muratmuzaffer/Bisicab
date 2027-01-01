import { DriverIdentityProvider } from '@/components/driver-identity';
import { NavFlagsProvider } from '@/components/nav-flags-provider';
import { ProfileHost } from '@/components/profile-host';
import { readDriverSession } from '@/lib/driver-session';
import { getNavFlags } from '@/lib/nav-flags-server';

/** Sürücü ve yönetim sayfaları: oturum, menü ayarları ve profil yalnızca burada yüklenir. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const initialFlags = await getNavFlags();
  const session = readDriverSession();

  return (
    <DriverIdentityProvider
      initialSession={session ? { driverName: session.driverName, phone: session.phone } : null}
    >
      <NavFlagsProvider initialFlags={initialFlags}>
        {children}
        <ProfileHost />
      </NavFlagsProvider>
    </DriverIdentityProvider>
  );
}
