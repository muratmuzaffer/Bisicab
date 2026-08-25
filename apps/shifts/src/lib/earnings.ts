import type { ShiftScheduleEntry } from './types';

/** Saatlik kazanç (₺). 8 saat = 2.800 ₺ */
export const HOURLY_EARNINGS_TL = 350;

/**
 * Resmi tatil / çift mesai günleri (ISO YYYY-MM-DD).
 * Bu günlerdeki vardiyalar 2× saatlik ücretle hesaplanır (8s → 5.600 ₺).
 */
export const DOUBLE_PAY_DATES = new Set<string>(['2026-08-30']);

export interface DriverEarningsRow {
  driverName: string;
  totalHours: number;
  /** Çift mesai günlerinde çalışılan saat (görüntüleme) */
  doublePayHours: number;
  shiftCount: number;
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
 */
export function computeEarningsRanking(
  entries: ShiftScheduleEntry[],
  hourlyRate = HOURLY_EARNINGS_TL
): DriverEarningsRow[] {
  const byName = new Map<
    string,
    {
      totalHours: number;
      doublePayHours: number;
      shiftCount: number;
      shifts4: number;
      shifts8: number;
      earnings: number;
    }
  >();

  for (const entry of entries) {
    const name = entry.driverName.trim();
    if (!name) continue;
    const hours = shiftHours(entry);
    const pay = earningsForShift(entry, hourlyRate);
    const current = byName.get(name) ?? {
      totalHours: 0,
      doublePayHours: 0,
      shiftCount: 0,
      shifts4: 0,
      shifts8: 0,
      earnings: 0,
    };
    current.totalHours += hours;
    if (isDoublePayDate(entry.shiftDate)) current.doublePayHours += hours;
    current.shiftCount += 1;
    if (hours === 4) current.shifts4 += 1;
    else current.shifts8 += 1;
    current.earnings += pay;
    byName.set(name, current);
  }

  return Array.from(byName.entries())
    .map(([driverName, stats]) => ({
      driverName,
      totalHours: stats.totalHours,
      doublePayHours: stats.doublePayHours,
      shiftCount: stats.shiftCount,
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
