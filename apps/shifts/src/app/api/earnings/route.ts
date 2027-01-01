import { NextResponse } from 'next/server';
import { fetchAllTimeEarningsRanking } from '@/lib/earnings-server';
import { todayIsoDateLocal } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const asOf = todayIsoDateLocal();
  const ranking = await fetchAllTimeEarningsRanking(asOf);
  return NextResponse.json(
    { ranking, asOf },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
