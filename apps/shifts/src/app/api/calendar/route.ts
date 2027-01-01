import { NextResponse } from 'next/server';
import { getDriverAccountById } from '@/lib/driver-auth-server';
import { readDriverSession } from '@/lib/driver-session';
import { signValue } from '@/lib/signed-cookie';

export const dynamic = 'force-dynamic';

/** Giriş yapan sürücünün kişiye özel takvim aboneliği yolu. */
export async function GET() {
  const session = readDriverSession();
  const account = session ? await getDriverAccountById(session.accountId) : null;
  if (!account?.isActive) {
    return NextResponse.json({ error: 'Giriş yapmanız gerekiyor' }, { status: 401 });
  }
  return NextResponse.json(
    { path: `/api/calendar/${account.id}.${signValue('calendar', account.id)}.ics` },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
