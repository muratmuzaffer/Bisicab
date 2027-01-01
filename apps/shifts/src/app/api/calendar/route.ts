import { NextResponse } from 'next/server';
import { buildIcs } from '@/lib/calendar';
import { getDriverAccountById } from '@/lib/driver-auth-server';
import { readDriverSession } from '@/lib/driver-session';
import { fetchScheduleWithSwaps } from '@/lib/supabase-server';
import { namesMatch } from '@/lib/utils';

export const dynamic = 'force-dynamic';

/** Giriş yapan sürücünün kendi vardiyaları, iPhone takviminin açtığı .ics dosyası olarak. */
export async function GET(request: Request) {
  const session = readDriverSession();
  const account = session ? await getDriverAccountById(session.accountId) : null;
  if (!account?.isActive) {
    return NextResponse.json({ error: 'Giriş yapmanız gerekiyor' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const year = Number(searchParams.get('year'));
  const month = Number(searchParams.get('month'));
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return NextResponse.json({ error: 'Geçersiz ay' }, { status: 400 });
  }

  const schedule = await fetchScheduleWithSwaps(year, month);
  const shifts = (schedule?.entries ?? []).filter((e) => namesMatch(e.driverName, account.driverName));
  if (shifts.length === 0) {
    return NextResponse.json({ error: 'Bu ay için vardiya bulunamadı' }, { status: 404 });
  }

  return new NextResponse(buildIcs(shifts), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="bisicab-${year}-${String(month).padStart(2, '0')}.ics"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
