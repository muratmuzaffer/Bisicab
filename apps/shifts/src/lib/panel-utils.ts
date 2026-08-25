import { formatStopForMessage, PANEL_FARE_TRY } from './panel-stops';
import type { CreateBoardingInput } from './panel-types';

export function todayIsoDateIstanbul(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function formatDateTrDots(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}.${m}.${y}`;
}

export function formatPriceTr(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function passengerLine(input: {
  men: number;
  women: number;
  children: number;
}): string {
  const parts: string[] = [];
  if (input.men > 0) parts.push(`${input.men} erkek`);
  if (input.women > 0) parts.push(`${input.women} kadın`);
  if (input.children > 0) parts.push(`${input.children} çocuk`);
  return parts.length > 0 ? parts.join(', ') : 'yolcu yok';
}

export function routeLine(input: {
  boardingStop: string;
  alightingStop: string;
  /** Excel alanı; mesajda kullanılmaz — Durak Dışı durak adından üretilir */
  offRoute?: string | null;
}): string {
  return `${formatStopForMessage(input.boardingStop)} - ${formatStopForMessage(input.alightingStop)}`;
}

export function buildBoardingMessage(input: CreateBoardingInput & { tripDate: string }): string {
  const price = input.priceTry ?? PANEL_FARE_TRY;
  return [
    formatDateTrDots(input.tripDate),
    input.personnelName.trim(),
    routeLine(input),
    passengerLine(input),
    formatPriceTr(price),
  ].join('\n');
}

export function greetingForNow(name?: string | null): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Istanbul',
      hour: 'numeric',
      hour12: false,
    }).format(new Date())
  );
  const first = name?.trim().split(/\s+/)[0] ?? '';
  let hi = 'Merhaba';
  if (hour >= 5 && hour < 12) hi = 'Günaydın';
  else if (hour >= 12 && hour < 18) hi = 'İyi günler';
  else if (hour >= 18 && hour < 22) hi = 'İyi akşamlar';
  else hi = 'İyi geceler';
  return first ? `${hi}, ${first}` : hi;
}

/** Excel'in Türkçe açtığı CSV (BOM). */
export function boardingsToCsv(
  rows: Array<{
    tripDate: string;
    personnelName: string;
    boardingStop: string;
    alightingStop: string;
    offRoute: string | null;
    women: number;
    men: number;
    children: number;
    paymentMethod: string;
    priceTry: number;
  }>
): string {
  const header = [
    'TARİH',
    'PERSONEL',
    'BİNİŞ',
    'İNİŞ',
    'GÜZERGAH DIŞI',
    'KADIN',
    'ERKEK',
    'ÇOCUK',
    'ÖDEME YÖNTEMİ',
    'FİYAT',
  ];
  const lines = [header.join(';')];
  for (const row of rows) {
    lines.push(
      [
        formatDateTrDots(row.tripDate),
        row.personnelName,
        row.boardingStop,
        row.alightingStop,
        row.offRoute ?? '',
        String(row.women),
        String(row.men),
        String(row.children),
        row.paymentMethod,
        formatPriceTr(row.priceTry),
      ]
        .map(csvEscape)
        .join(';')
    );
  }
  return `\uFEFF${lines.join('\r\n')}`;
}

function csvEscape(value: string): string {
  if (/[;"\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
