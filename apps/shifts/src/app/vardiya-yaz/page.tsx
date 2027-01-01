import { ScheduleEditClient } from '@/components/schedule-edit-client';
import { listEditorDriverNames } from '@/lib/schedule-edit-server';
import { pickDefaultScheduleMonth } from '@/lib/schedule-month';
import { fetchAvailableMonths } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export default async function ScheduleEditPage() {
  const available = await fetchAvailableMonths();
  const { year, month } = pickDefaultScheduleMonth(available);
  let driverNames: string[] = [];
  try {
    driverNames = await listEditorDriverNames(year, month);
  } catch {
    driverNames = [];
  }

  return <ScheduleEditClient driverNames={driverNames} year={year} month={month} />;
}
