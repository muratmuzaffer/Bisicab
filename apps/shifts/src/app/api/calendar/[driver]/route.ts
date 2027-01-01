import { buildShiftCalendar } from '@/lib/shift-calendar';
import { fetchAvailableMonths, fetchScheduleWithSwaps } from '@/lib/supabase-server';
import { namesMatch } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { driver: string } }) {
  const driverName = decodeURIComponent(params.driver).replace(/\.ics$/i, '').trim();
  if (!driverName) {
    return new Response('Sürücü adı gerekli', { status: 400 });
  }

  // Geçen aydan itibaren yayınlanmış tüm aylar
  const now = new Date();
  const fromKey = now.getUTCFullYear() * 12 + now.getUTCMonth() - 1;
  const months = (await fetchAvailableMonths()).filter(
    ({ year, month }) => year * 12 + (month - 1) >= fromKey
  );
  const schedules = await Promise.all(
    months.map(({ year, month }) => fetchScheduleWithSwaps(year, month))
  );
  const entries = schedules
    .flatMap((schedule) => schedule?.entries ?? [])
    .filter((entry) => namesMatch(entry.driverName, driverName))
    .sort((a, b) => a.shiftDate.localeCompare(b.shiftDate));

  const download = new URL(request.url).searchParams.has('download');
  return new Response(buildShiftCalendar(driverName, entries), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="bisicab-vardiya.ics"`,
      'Cache-Control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600',
    },
  });
}
