import {
  ArrowLeftRight,
  CalendarDays,
  Gift,
  Store,
  Users,
  Bus,
  type LucideIcon,
} from 'lucide-react';

export interface AppNavItem {
  href: string;
  label: string;
  /** Mobil alt menüde kısa etiket */
  shortLabel?: string;
  icon: LucideIcon;
}

export const APP_NAV_ITEMS: AppNavItem[] = [
  { href: '/', label: 'Çizelge', shortLabel: 'Çizelge', icon: CalendarDays },
  { href: '/ortak', label: 'Ortak mesai', shortLabel: 'Ortak', icon: Users },
  { href: '/degisim', label: 'Değişim', shortLabel: 'Değişim', icon: ArrowLeftRight },
  { href: '/pazar', label: 'Pazar', shortLabel: 'Pazar', icon: Store },
  { href: '/firsatlar', label: 'Fırsatlar', shortLabel: 'Fırsatlar', icon: Gift },
  { href: '/panel', label: 'Panel', shortLabel: 'Panel', icon: Bus },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  // Panel ile Panel Admin ayrı menü öğeleri olabilir
  if (href === '/panel') return pathname === '/panel';
  if (href === '/panel/admin') {
    return pathname === '/panel/admin' || pathname.startsWith('/panel/admin/');
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
