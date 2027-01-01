import { ScheduleEditClient } from '@/components/schedule-edit-client';
import { listEditorDriverNames } from '@/lib/schedule-edit-server';
import { hasDriverAccess } from '@/lib/driver-access';
import { readDriverSession } from '@/lib/driver-session';
import { isScheduleEditor } from '@/lib/user-restrictions';
import { pickDefaultScheduleMonth } from '@/lib/schedule-month';
import { fetchAvailableMonths } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export default async function ScheduleEditPage() {
  // Yetkisiz kişiye sürücü adları hiç gönderilmez; yönlendirmeyi NavFlagsProvider yapar.
  if (!isScheduleEditor(readDriverSession()?.driverName) || !(await hasDriverAccess())) return null;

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
