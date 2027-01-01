import type { ShiftScheduleEntry } from './types';
import { foldNameKey, preferDriverDisplayName } from './utils';

/** Saatlik kazanç (₺). 8 saat = 2.800 ₺ */
export const HOURLY_EARNINGS_TL = 350;

/** Profil / sıralama istatistikleri bu tarihten itibaren (dahil) sayılır. */
export const EARNINGS_STATS_FROM = '2026-07-01';

export const EARNINGS_STATS_FROM_LABEL = 'Temmuz’dan beri (kişisel)';


/**
 * Resmi tatil / çift mesai günleri (ISO YYYY-MM-DD).
 * Bu günlerdeki vardiyalar 2× saatlik ücretle hesaplanır (8s → 5.600 ₺).
 */
export const DOUBLE_PAY_DATES = new Set<string>(['2026-08-30', '2026-10-28', '2026-10-29']);

export interface DriverEarningsRow {
  driverName: string;
  totalHours: number;
  /** Çift mesai günlerinde çalışılan saat (görüntüleme) */
  doublePayHours: number;
  shiftCount: number;
  /** En az bir vardiya olan farklı gün sayısı */
  dayCount: number;
  shifts4: number;
  shifts8: number;
  earnings: number;
}

export function isDoublePayDate(shiftDate: string): boolean {
  return DOUBLE_PAY_DATES.has(shiftDate.trim());
}

export function shiftHours(entry: Pick<ShiftScheduleEntry, 'durationHours'>): number {
  return entry.durationHours === 4 ? 4 : 8;
}

/** Tek vardiyanın kazancı (çift mesai gününde 2×). */
export function earningsForShift(
  entry: Pick<ShiftScheduleEntry, 'durationHours' | 'shiftDate'>,
  hourlyRate = HOURLY_EARNINGS_TL
): number {
  const hours = shiftHours(entry);
  const multiplier = isDoublePayDate(entry.shiftDate) ? 2 : 1;
  return hours * hourlyRate * multiplier;
}

/**
 * Çalışılan saate göre kazanç; en çoktan aza.
 * entries: PDF çizelgesi + Değişim + Pazar satışları uygulanmış güncel vardiyalar olmalı.
 * Aynı kişi (KARATAS / Karataş, YILDIRIM / Yıldırım) tek satırda birleştirilir.
 */
export function computeEarningsRanking(
  entries: ShiftScheduleEntry[],
  hourlyRate = HOURLY_EARNINGS_TL
): DriverEarningsRow[] {
  const byKey = new Map<
    string,
    {
      displayName: string;
      totalHours: number;
      doublePayHours: number;
      shiftCount: number;
      dates: Set<string>;
      shifts4: number;
      shifts8: number;
      earnings: number;
    }
  >();

  for (const entry of entries) {
    const name = entry.driverName.trim();
    if (!name) continue;
    const key = foldNameKey(name);
    const hours = shiftHours(entry);
    const pay = earningsForShift(entry, hourlyRate);
    const current = byKey.get(key);
    if (!current) {
      byKey.set(key, {
        displayName: name,
        totalHours: hours,
        doublePayHours: isDoublePayDate(entry.shiftDate) ? hours : 0,
        shiftCount: 1,
        dates: new Set([entry.shiftDate]),
        shifts4: hours === 4 ? 1 : 0,
        shifts8: hours === 8 ? 1 : 0,
        earnings: pay,
      });
      continue;
    }
    current.displayName = preferDriverDisplayName(current.displayName, name);
    current.totalHours += hours;
    if (isDoublePayDate(entry.shiftDate)) current.doublePayHours += hours;
    current.shiftCount += 1;
    current.dates.add(entry.shiftDate);
    if (hours === 4) current.shifts4 += 1;
    else current.shifts8 += 1;
    current.earnings += pay;
  }

  return Array.from(byKey.values())
    .map((stats) => ({
      driverName: stats.displayName,
      totalHours: stats.totalHours,
      doublePayHours: stats.doublePayHours,
      shiftCount: stats.shiftCount,
      dayCount: stats.dates.size,
      shifts4: stats.shifts4,
      shifts8: stats.shifts8,
      earnings: stats.earnings,
    }))
    .sort((a, b) => {
      if (b.earnings !== a.earnings) return b.earnings - a.earnings;
      return a.driverName.localeCompare(b.driverName, 'tr');
    });
}

export function formatEarningsTl(amount: number): string {
  return (
    new Intl.NumberFormat('tr-TR', {
      maximumFractionDigits: 0,
    }).format(amount) + ' ₺'
  );
}

export function doublePayDatesLabel(): string {
  return Array.from(DOUBLE_PAY_DATES)
    .sort()
    .map((iso) => {
      const [, m, d] = iso.split('-');
      return `${Number(d)}.${Number(m)}`;
    })
    .join(', ');
}
