import {
  computeEarningsRanking,
  EARNINGS_STATS_FROM,
  type DriverEarningsRow,
} from './earnings';
import { fetchAvailableMonths, fetchScheduleWithSwaps } from './supabase-server';
import { todayIsoDateLocal } from './utils';

/**
 * Temmuz'dan bugüne (dahil) yayınlanmış vardiyalardan toplam kazanç sıralaması.
 */
export async function fetchAllTimeEarningsRanking(
  asOfDate = todayIsoDateLocal()
): Promise<DriverEarningsRow[]> {
  const months = await fetchAvailableMonths();
  if (months.length === 0) return [];

  const fromParts = EARNINGS_STATS_FROM.split('-').map(Number);
  const fromYear = fromParts[0]!;
  const fromMonth = fromParts[1]!;

  const relevantMonths = months.filter(
    ({ year, month }) => year * 12 + month >= fromYear * 12 + fromMonth
  );
  if (relevantMonths.length === 0) return [];

  const schedules = await Promise.all(
    relevantMonths.map(({ year, month }) => fetchScheduleWithSwaps(year, month))
  );

  const entries = schedules.flatMap((schedule) =>
    (schedule?.entries ?? []).filter(
      (entry) =>
        entry.shiftDate >= EARNINGS_STATS_FROM && entry.shiftDate <= asOfDate
    )
  );

  return computeEarningsRanking(entries);
}
