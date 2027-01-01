import { PanelClient } from '@/components/panel-client';
import { pickDefaultScheduleMonth } from '@/lib/schedule-month';
import { fetchAllDriverNames, fetchAvailableMonths } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Bisicab Panel',
  description: 'Günlük biniş kaydı',
};

export default async function PanelPage() {
  const available = await fetchAvailableMonths();
  const { year, month } = pickDefaultScheduleMonth(available);
  const driverNames = await fetchAllDriverNames(year, month);

  return <PanelClient driverNames={driverNames} />;
}
