import { NextResponse } from 'next/server';
import { getDriverAccountById } from '@/lib/driver-auth-server';
import {
  createSessionToken,
  DRIVER_REMEMBER_DAYS,
  readDriverSession,
  setDriverSessionCookie,
} from '@/lib/driver-session';
import { formatPhoneDisplay } from '@/lib/phone-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = readDriverSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const account = await getDriverAccountById(session.accountId);
  if (!account || !account.isActive) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  // Aktif kullanımda oturumu yenile — sık sık şifre sormasın
  const remainingSec = session.exp - Math.floor(Date.now() / 1000);
  if (remainingSec < (DRIVER_REMEMBER_DAYS * 24 * 60 * 60) / 2) {
    const token = createSessionToken(
      {
        accountId: account.id,
        phone: account.phone,
        driverName: account.driverName,
      },
      DRIVER_REMEMBER_DAYS
    );
    setDriverSessionCookie(token, DRIVER_REMEMBER_DAYS);
  }

  return NextResponse.json({
    authenticated: true,
    phone: account.phone,
    phoneDisplay: formatPhoneDisplay(account.phone),
    driverName: account.driverName,
    hasPassword: Boolean(account.passwordHash),
    avatarUrl: account.avatarUrl,
  });
}
