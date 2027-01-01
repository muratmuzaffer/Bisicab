import { hasDriverAccess } from '@/lib/driver-access';
import { SwapClient } from '@/components/swap-client';
import { fetchDriverNamesForMonth, fetchSwaps } from '@/lib/swap-server';
import { fetchAvailableMonths, fetchScheduleWithSwaps } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export default async function SwapPage() {
  // Giriş yoksa veri hiç gönderilmez; giriş ekranını DriverIdentityProvider gösterir.
  if (!(await hasDriverAccess())) return null;

  const available = await fetchAvailableMonths();
  const now = new Date();
  const year = available[0]?.year ?? now.getFullYear();
  const month = available[0]?.month ?? now.getMonth() + 1;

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
