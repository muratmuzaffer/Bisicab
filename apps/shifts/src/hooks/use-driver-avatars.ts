'use client';

import { useCallback, useEffect, useState } from 'react';
import { foldNameKey } from '@/lib/utils';

export function useDriverAvatars() {
  const [avatars, setAvatars] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/profiles', { cache: 'no-store' });
      const json = await res.json();
      if (json.avatars && typeof json.avatars === 'object') {
        setAvatars(json.avatars as Record<string, string>);
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const setAvatarForName = useCallback((name: string, url: string) => {
    const key = foldNameKey(name);
    setAvatars((prev) => ({ ...prev, [key]: url }));
  }, []);

  return { avatars, loading, refresh, setAvatarForName };
}
