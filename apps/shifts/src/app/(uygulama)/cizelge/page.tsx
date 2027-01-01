import { hasDriverAccess } from '@/lib/driver-access';
import { ScheduleClient } from '@/components/schedule-client';
import { pickDefaultScheduleMonth } from '@/lib/schedule-month';
import { fetchAvailableMonths, fetchScheduleWithSwaps } from '@/lib/supabase-server';

export const metadata = { title: 'Çizelge · BisiCab Vardiya' };

export const dynamic = 'force-dynamic';

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: { y?: string; m?: string };
}) {
  // Giriş yoksa veri hiç gönderilmez; giriş ekranını DriverIdentityProvider gösterir.
  if (!(await hasDriverAccess())) return null;

  const requestedYear = parseInt(searchParams.y ?? '', 10);
  const requestedMonth = parseInt(searchParams.m ?? '', 10);
  const hasRequested = Boolean(requestedYear && requestedMonth);

  const monthsPromise = fetchAvailableMonths();
  const requestedDataPromise = hasRequested
    ? fetchScheduleWithSwaps(requestedYear, requestedMonth)
    : null;
  const availableMonths = await monthsPromise;

  let year: number;
  let month: number;

  if (hasRequested) {
    year = requestedYear;
    month = requestedMonth;
  } else {
    const picked = pickDefaultScheduleMonth(availableMonths);
    year = picked.year;
    month = picked.month;
  }

  const data = await (requestedDataPromise ?? fetchScheduleWithSwaps(year, month));

  return (
    <ScheduleClient
      initialData={data}
      availableMonths={availableMonths}
      initialYear={year}
      initialMonth={month}
    />
  );
}
