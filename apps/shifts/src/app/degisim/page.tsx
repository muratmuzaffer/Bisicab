import { SwapClient } from '@/components/swap-client';
import { pickDefaultScheduleMonth } from '@/lib/schedule-month';
import { fetchDriverNamesForMonth, fetchSwaps } from '@/lib/swap-server';
import { fetchAvailableMonths, fetchScheduleWithSwaps } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export default async function SwapPage() {
  const available = await fetchAvailableMonths();
  const { year, month } = pickDefaultScheduleMonth(available);

  const [swaps, schedule] = await Promise.all([
    fetchSwaps(200),
    fetchScheduleWithSwaps(year, month),
  ]);
  const driverNames = schedule
    ? Array.from(new Set(schedule.entries.map((e) => e.driverName))).sort((a, b) =>
        a.localeCompare(b, 'tr')
      )
    : await fetchDriverNamesForMonth(year, month);

  return (
    <SwapClient
      driverNames={driverNames}
      entries={schedule?.entries ?? []}
      initialSwaps={swaps}
      year={year}
      month={month}
    />
  );
}
