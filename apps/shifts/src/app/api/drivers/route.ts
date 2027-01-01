import { NextResponse } from 'next/server';
import { pickDefaultScheduleMonth } from '@/lib/schedule-month';
import { fetchAllDriverNames, fetchAvailableMonths } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const available = await fetchAvailableMonths();
  const { year, month } = pickDefaultScheduleMonth(available);
  const names = await fetchAllDriverNames(year, month);
  return NextResponse.json({ names, year, month });
}
