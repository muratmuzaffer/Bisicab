'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useOptionalDriverIdentity } from '@/components/driver-identity';
import { ProfileSheet } from '@/components/profile-sheet';
import { useDriverAvatars } from '@/hooks/use-driver-avatars';
import { avatarForName } from '@/components/driver-avatar';
import { useAllTimeEarnings } from '@/hooks/use-all-time-earnings';

/**
 * Üst menüdeki profil chip'inden açılır.
 * Ana sayfa (çizelge) kendi sheet'ini açtığı için orada dinlemeyi atlarız.
 */
export function ProfileHost() {
  const identity = useOptionalDriverIdentity();
  const pathname = usePathname() ?? '/';
  const { avatars, setAvatarForName } = useDriverAvatars();
  const [open, setOpen] = useState(false);
  const { myRow } = useAllTimeEarnings(identity?.name);

  const isHome = pathname === '/cizelge';

  useEffect(() => {
    if (isHome) return;
    const handler = () => setOpen(true);
    window.addEventListener('bisicab-open-profile', handler);
    return () => window.removeEventListener('bisicab-open-profile', handler);
  }, [isHome]);

  if (!identity?.name || isHome) return null;

  const avatar = identity.avatarUrl ?? avatarForName(avatars, identity.name);

  return (
    <ProfileSheet
      open={open}
      onClose={() => setOpen(false)}
      driverName={identity.name}
      avatarUrl={avatar}
      stats={myRow?.row ?? null}
      canUpload
      onAvatarUpdated={(url) => {
        identity.setAvatarUrl(url);
        setAvatarForName(identity.name, url);
      }}
      onLogout={() => {
        setOpen(false);
        void identity.logout();
      }}
    />
  );
}
