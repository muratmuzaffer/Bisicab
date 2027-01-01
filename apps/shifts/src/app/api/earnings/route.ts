import { NextResponse } from 'next/server';
import { denyWithoutDriverAccess } from '@/lib/driver-access';
import { fetchAllTimeEarningsRanking } from '@/lib/earnings-server';
import { todayIsoDateLocal } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await denyWithoutDriverAccess();
  if (denied) return denied;

  const asOf = todayIsoDateLocal();
  const ranking = await fetchAllTimeEarningsRanking(asOf);
  return NextResponse.json(
    { ranking, asOf },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
