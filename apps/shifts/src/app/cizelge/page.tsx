import { hasDriverAccess } from '@/lib/driver-access';
import { ScheduleClient } from '@/components/schedule-client';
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

  const availableMonths = await fetchAvailableMonths();

  let year: number;
  let month: number;

  if (searchParams.y && searchParams.m) {
    year = parseInt(searchParams.y, 10);
    month = parseInt(searchParams.m, 10);
  } else {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const hasCurrent = availableMonths.some(
      (m) => m.year === currentYear && m.month === currentMonth
    );

    if (hasCurrent) {
      year = currentYear;
      month = currentMonth;
    } else if (availableMonths.length > 0) {
      year = availableMonths[0]!.year;
      month = availableMonths[0]!.month;
    } else {
      year = currentYear;
      month = currentMonth;
    }
  }

  const data = await fetchScheduleWithSwaps(year, month);

  return (
    <ScheduleClient
      initialData={data}
      availableMonths={availableMonths}
      initialYear={year}
      initialMonth={month}
    />
  );
}
