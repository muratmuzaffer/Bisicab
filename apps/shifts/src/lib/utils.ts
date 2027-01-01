import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const MONTH_NAMES_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

export const DAY_NAMES_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'] as const;
export const DAY_NAMES_FULL_TR = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
] as const;

/** Takvim ızgarası pazartesi ile başlar; sütun sırası bu diziyle aynıdır. */
export const WEEK_DAYS_TR_MONDAY_FIRST = [
  { short: 'Pzt', full: 'Pazartesi', calendar: 'Pzt' },
  { short: 'Sal', full: 'Salı', calendar: 'Salı' },
  { short: 'Çar', full: 'Çarşamba', calendar: 'Çarşamba' },
  { short: 'Per', full: 'Perşembe', calendar: 'Perşembe' },
  { short: 'Cum', full: 'Cuma', calendar: 'Cuma' },
  { short: 'Cmt', full: 'Cumartesi', calendar: 'Cumartesi' },
  { short: 'Paz', full: 'Pazar', calendar: 'Pazar' },
] as const;

/** getDay() (0 = Pazar) değerini pazartesi başlangıçlı sütun indeksine çevirir. */
export function mondayFirstIndex(day: number): number {
  return (day + 6) % 7;
}

export function formatMonthYear(year: number, month: number): string {
  return `${MONTH_NAMES_TR[month - 1]} ${year}`;
}

export function formatDateTr(isoDate: string): string {
  const d = new Date(isoDate + 'T12:00:00');
  const day = d.getDate();
  const month = MONTH_NAMES_TR[d.getMonth()];
  const weekday = DAY_NAMES_FULL_TR[d.getDay()];
  return `${day} ${month}, ${weekday}`;
}

export function formatTime(time: string | null): string {
  if (!time) return '';
  return time.slice(0, 5);
}

export function normalizeName(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ');
}

/** PDF (KARATAS) ile hesap (Karataş) yazımlarını aynı anahtara indirger. */
export function foldNameKey(name: string): string {
  return normalizeName(name)
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u');
}

/** Görünen isim: daha fazla Türkçe karakter / Title Case tercihi. */
export function preferDriverDisplayName(a: string, b: string): string {
  if (a === b) return a;
  const trScore = (s: string) => (s.match(/[İıŞşĞğÜüÖöÇç]/g) ?? []).length;
  const sa = trScore(a);
  const sb = trScore(b);
  if (sa !== sb) return sa > sb ? a : b;
  // Hepsi büyük harf PDF yazımından kaçın
  const aAllCaps = a === a.toLocaleUpperCase('tr-TR') && /[A-ZİŞĞÜÖÇ]/.test(a);
  const bAllCaps = b === b.toLocaleUpperCase('tr-TR') && /[A-ZİŞĞÜÖÇ]/.test(b);
  if (aAllCaps !== bAllCaps) return aAllCaps ? b : a;
  if (a.length !== b.length) return a.length >= b.length ? a : b;
  return a.localeCompare(b, 'tr') <= 0 ? a : b;
}

export function namesMatch(a: string, b: string): boolean {
  const ta = a.trim();
  const tb = b.trim();
  if (!ta || !tb) return false;
  const na = foldNameKey(ta);
  const nb = foldNameKey(tb);
  return na === nb || na.includes(nb) || nb.includes(na);
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function todayIsoDateLocal(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function isToday(isoDate: string): boolean {
  return isoDate === todayIsoDateLocal();
}

export function durationLabel(hours: 4 | 8): string {
  return hours === 4 ? '4s' : '8s';
}

export function durationDescription(hours: 4 | 8): string {
  return hours === 4 ? '4 saatlik vardiya' : '8 saatlik vardiya';
}
