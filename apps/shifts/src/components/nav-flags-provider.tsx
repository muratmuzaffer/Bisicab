'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useOptionalDriverIdentity } from '@/components/driver-identity';
import { APP_NAV_ITEMS, type AppNavItem } from '@/components/app-nav';
import {
  defaultNavFlags,
  mergeNavFlags,
  navHrefForPathname,
  type NavFlags,
} from '@/lib/nav-flags';
import {
  isMarketHiddenForUser,
  isPanelOnlyPathAllowed,
  isScheduleEditor,
  PANEL_ONLY_NAV_ITEMS,
  resolvePanelOnlyIdentity,
  SCHEDULE_EDITOR_NAV_ITEM,
} from '@/lib/user-restrictions';

type NavFlagsContextValue = {
  flags: NavFlags;
  items: AppNavItem[];
  loading: boolean;
  refresh: () => Promise<void>;
  applyFlags: (next: NavFlags) => void;
};

const NavFlagsContext = createContext<NavFlagsContextValue | null>(null);

export function NavFlagsProvider({
  children,
  initialFlags,
}: {
  children: ReactNode;
  /** Sunucudan gelen bayraklar — ilk boyamada flash olmasın */
  initialFlags?: NavFlags | null;
}) {
  const pathname = usePathname() ?? '/';
  const identity = useOptionalDriverIdentity();
  const chiefName = resolvePanelOnlyIdentity(identity?.name, identity?.panelOnlyHint);
  const hideMarket = isMarketHiddenForUser(identity?.name) || Boolean(chiefName);
  const panelOnly = Boolean(chiefName);
  const scheduleEditor = isScheduleEditor(identity?.name);
  const seeded = initialFlags ? mergeNavFlags(initialFlags) : null;
  const [flags, setFlags] = useState<NavFlags>(() => seeded ?? defaultNavFlags());
  const [loading, setLoading] = useState(!seeded);

  const applyFlags = useCallback((next: NavFlags) => {
    setFlags(mergeNavFlags(next));
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/nav-flags?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { Pragma: 'no-cache', 'Cache-Control': 'no-cache' },
      });
      const json = (await res.json()) as { flags?: NavFlags };
      if (res.ok && json.flags) setFlags(mergeNavFlags(json.flags));
    } catch {
      /* keep current / defaults */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Sunucu bayrağı varsa arka planda sessiz yenile; yoksa hemen çek
    void refresh();
    const id = window.setInterval(() => void refresh(), 15_000);
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const items = useMemo(() => {
    // Bayraklar gelmeden varsayılan (hepsi açık) menüyü gösterme
    if (loading && !seeded) return [];
    // Şef: yalnızca Panel + Panel Admin (yönetim bayraklarından bağımsız)
    if (panelOnly) return PANEL_ONLY_NAV_ITEMS;
    const base = APP_NAV_ITEMS.filter((item) => {
      if (flags[item.href] === false) return false;
      // Bu kullanıcı Pazar’ı yönetimde açık olsa bile asla görmez
      if (hideMarket && item.href === '/pazar') return false;
      return true;
    });
    if (scheduleEditor) {
      return [...base, SCHEDULE_EDITOR_NAV_ITEM];
    }
    return base;
  }, [flags, loading, seeded, hideMarket, panelOnly, scheduleEditor]);

  const value = useMemo(
    () => ({ flags, items, loading, refresh, applyFlags }),
    [flags, items, loading, refresh, applyFlags]
  );

  // Şef yanlış sayfada: çizelge hiç boyanmasın (redirect öncesi flash yok)
  const hideNonPanelForChief = panelOnly && !isPanelOnlyPathAllowed(pathname);

  return (
    <NavFlagsContext.Provider value={value}>
      <NavRouteGuard />
      {hideNonPanelForChief ? (
        <div className="flex min-h-screen items-center justify-center bg-mesh">
          <Loader2 className="h-8 w-8 animate-spin text-brand-light" />
        </div>
      ) : (
        children
      )}
    </NavFlagsContext.Provider>
  );
}

function NavRouteGuard() {
  const ctx = useContext(NavFlagsContext);
  const pathname = usePathname();
  const router = useRouter();
  const identity = useOptionalDriverIdentity();

  useEffect(() => {
    if (!ctx || ctx.loading) return;

    const chief = resolvePanelOnlyIdentity(identity?.name, identity?.panelOnlyHint);

    // Şef: yalnızca /panel*
    if (chief) {
      if (!isPanelOnlyPathAllowed(pathname)) {
        router.replace('/panel');
      }
      return;
    }

    // Vardiya yaz: sadece schedule editor
    if (pathname.startsWith('/vardiya-yaz')) {
      if (!isScheduleEditor(identity?.name)) {
        router.replace('/cizelge');
      }
      return;
    }

    if (pathname.startsWith('/yonetim')) return;
    if (pathname.startsWith('/panel/admin')) return;

    const href = navHrefForPathname(pathname);
    if (!href) return;
    if (ctx.flags[href] !== false) {
      // Global bayrak açık olsa bile kısıtlı kullanıcı /pazar’a giremez
      if (href === '/pazar' && isMarketHiddenForUser(identity?.name)) {
        const fallback = ctx.items[0]?.href ?? '/cizelge';
        if (fallback !== pathname) router.replace(fallback);
      }
      return;
    }

    const fallback = ctx.items[0]?.href;
    if (fallback && fallback !== pathname) {
      router.replace(fallback);
    }
  }, [ctx, pathname, router, identity?.name, identity?.panelOnlyHint]);

  return null;
}

export function useNavFlags(): NavFlagsContextValue {
  const ctx = useContext(NavFlagsContext);
  if (!ctx) {
    return {
      flags: defaultNavFlags(),
      items: APP_NAV_ITEMS,
      loading: false,
      refresh: async () => undefined,
      applyFlags: () => undefined,
    };
  }
  return ctx;
}
