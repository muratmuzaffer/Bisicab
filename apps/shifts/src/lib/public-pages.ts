/** Herkese açık (girişsiz) tanıtım sayfaları. Reklam yalnızca bunlarda yüklenir. */
export const SITE_URL = 'https://bisicab-shifts.vercel.app';

export const PUBLIC_NAV = [
  { href: '/guzergah', label: 'Güzergâh' },
  { href: '/ucretler', label: 'Ücretler' },
  { href: '/gezi-rehberi', label: 'Gezi rehberi' },
  { href: '/sss', label: 'Sık sorulanlar' },
] as const;

export const PUBLIC_PATHS: string[] = [...PUBLIC_NAV.map((i) => i.href), '/hakkinda', '/gizlilik'];
