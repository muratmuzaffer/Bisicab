import { OverlapClient } from '@/components/overlap-client';
import { pickDefaultScheduleMonth } from '@/lib/schedule-month';
import { fetchAvailableMonths, fetchScheduleWithSwaps } from '@/lib/supabase-server';

export default async function OverlapPage() {
  const availableMonths = await fetchAvailableMonths();
  const { year, month } = pickDefaultScheduleMonth(availableMonths);

  const data = await fetchScheduleWithSwaps(year, month);
  const driverNames = data
    ? Array.from(new Set(data.entries.map((e) => e.driverName))).sort((a, b) =>
        a.localeCompare(b, 'tr')
      )
    : [];

  return (
    <OverlapClient
      initialData={data}
      driverNames={driverNames}
      initialYear={year}
      initialMonth={month}
    />
  );
}
