import { formatStopForMessage, PANEL_FARE_TRY, excelBoardingColumns } from './panel-stops';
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

export function routeStops(input: {
  boardingStop: string;
  alightingStop: string;
  viaStops?: string[] | null;
}): string[] {
  const via = (input.viaStops ?? []).map((s) => s.trim()).filter(Boolean);
  return [input.boardingStop.trim(), ...via, input.alightingStop.trim()].filter(Boolean);
}

export function routeLine(input: {
  boardingStop: string;
  alightingStop: string;
  viaStops?: string[] | null;
  /** Excel alanı; mesajda kullanılmaz — Durak Dışı durak adından üretilir */
  offRoute?: string | null;
}): string {
  return routeStops(input).map(formatStopForMessage).join(' - ');
}

/** Türkçe/İngilizce ondalık girdiyi sayıya çevirir (172,25 → 172.25). */
export function parsePriceInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s/g, '').replace(',', '.');
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned) && !/^\d+\.$/.test(cleaned)) {
    const n = Number(cleaned);
    if (!Number.isFinite(n) || n < 0) return null;
    return Math.round(n * 100) / 100;
  }
  const n = Number(cleaned.replace(/\.$/, ''));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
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
    const cols = excelBoardingColumns(row);
    lines.push(
      [
        formatDateTrDots(row.tripDate),
        row.personnelName,
        cols.boarding,
        cols.alighting,
        cols.offRoute,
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
