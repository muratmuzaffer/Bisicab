import { PanelClient } from '@/components/panel-client';
import { fetchAllDriverNames, fetchAvailableMonths } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Bisicab Panel',
  description: 'Günlük biniş kaydı',
};

export default async function PanelPage() {
  const available = await fetchAvailableMonths();
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const hasCurrent = available.some((m) => m.year === currentYear && m.month === currentMonth);
  const year = hasCurrent ? currentYear : available[0]?.year ?? currentYear;
  const month = hasCurrent ? currentMonth : available[0]?.month ?? currentMonth;
  const driverNames = await fetchAllDriverNames(year, month);

  return <PanelClient driverNames={driverNames} />;
}
