import { APP_NAV_ITEMS } from '@/components/app-nav';

/** href → enabled */
export type NavFlags = Record<string, boolean>;

export function defaultNavFlags(): NavFlags {
  return Object.fromEntries(APP_NAV_ITEMS.map((item) => [item.href, true]));
}

export function mergeNavFlags(partial?: Partial<NavFlags> | null): NavFlags {
  const base = defaultNavFlags();
  if (!partial) return base;
  for (const item of APP_NAV_ITEMS) {
    if (typeof partial[item.href] === 'boolean') {
      base[item.href] = partial[item.href]!;
    }
  }
  return base;
}

export function isNavHrefEnabled(flags: NavFlags, href: string): boolean {
  return flags[href] !== false;
}

/** Pathname hangi menü href'ine ait? */
export function navHrefForPathname(pathname: string): string | null {
  const sorted = [...APP_NAV_ITEMS].sort((a, b) => b.href.length - a.href.length);
  for (const item of sorted) {
    if (item.href === '/') {
      if (pathname === '/') return '/';
      continue;
    }
    if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
      // /panel/admin yönetim değil; panel menüsü
      return item.href;
    }
  }
  return null;
}
