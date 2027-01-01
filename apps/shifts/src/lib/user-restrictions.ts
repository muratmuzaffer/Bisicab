import { Bus, CalendarPlus, Shield } from 'lucide-react';
import type { AppNavItem } from '@/components/app-nav';
import { namesMatch, normalizeName } from '@/lib/utils';

/**
 * Bu kullanıcılar Pazar menüsünü / sayfasını / etiketlerini asla görmez.
 * Satışlar Değişim’de sıradan değişim gibi görünür.
 */
const MARKET_HIDDEN_DRIVER_NAMES = ['Can Ateşgüneş'] as const;

/**
 * Şef: yalnızca Panel + Panel Admin. Çizelge / Değişim / Ortak vb. yok.
 */
const PANEL_ONLY_DRIVER_NAMES = ['Can Ateşgüneş'] as const;

/**
 * Çizelgeye istediği kişiye 4/8 saat vardiya yazabilir.
 */
const SCHEDULE_EDITOR_DRIVER_NAMES = ['Murat Muzaffer', 'Murat MUZAFFER'] as const;

export const PANEL_ONLY_NAV_ITEMS: AppNavItem[] = [
  { href: '/panel', label: 'Panel', shortLabel: 'Panel', icon: Bus },
  { href: '/panel/admin', label: 'Panel Admin', shortLabel: 'Admin', icon: Shield },
];

export const SCHEDULE_EDITOR_NAV_ITEM: AppNavItem = {
  href: '/vardiya-yaz',
  label: 'Vardiya yaz',
  shortLabel: 'Yaz',
  icon: CalendarPlus,
};

export function isMarketHiddenForUser(driverName: string | null | undefined): boolean {
  const n = driverName?.trim();
  if (!n) return false;
  return MARKET_HIDDEN_DRIVER_NAMES.some((blocked) => namesMatch(n, blocked));
}

export function isPanelOnlyUser(driverName: string | null | undefined): boolean {
  const n = driverName?.trim();
  if (!n) return false;
  return PANEL_ONLY_DRIVER_NAMES.some((blocked) => namesMatch(n, blocked));
}

export function isScheduleEditor(driverName: string | null | undefined): boolean {
  const n = driverName?.trim();
  if (!n) return false;
  return SCHEDULE_EDITOR_DRIVER_NAMES.some((allowed) => namesMatch(n, allowed));
}

/**
 * Oturum adı veya çıkış sonrası kalan ipucu.
 * Şef menüsü / yönlendirme için istemci tarafında kullan.
 */
export function resolvePanelOnlyIdentity(
  driverName: string | null | undefined,
  hintName?: string | null
): string | null {
  if (isPanelOnlyUser(driverName)) return driverName!.trim();
  if (isPanelOnlyUser(hintName)) return hintName!.trim();
  return null;
}

export function isPanelOnlyPathAllowed(pathname: string): boolean {
  return pathname === '/panel' || pathname.startsWith('/panel/');
}

/** Panel selamlama hitabı (şef: Can Bey) */
export function greetingAddressName(fullName: string | null | undefined): string {
  const n = fullName?.trim();
  if (!n) return '';
  if (isPanelOnlyUser(n)) {
    const first = n.split(/\s+/)[0] ?? n;
    return `${first} Bey`;
  }
  const parts = n.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, -1).join(' ');
  return parts[0] ?? '';
}

/** Not satırından Pazar markasını temizle */
export function sanitizeSwapNoteWithoutMarket(note: string | null | undefined): string | null {
  if (!note?.trim()) return null;
  const cleaned = note
    .replace(/^Pazar\s*·\s*/i, '')
    .replace(/\s*·\s*#[0-9a-f-]{8,}$/i, '')
    .trim();
  return cleaned || null;
}

export function isBlockedMarketDriverName(name: string): boolean {
  return MARKET_HIDDEN_DRIVER_NAMES.some(
    (blocked) => normalizeName(blocked) === normalizeName(name)
  );
}
