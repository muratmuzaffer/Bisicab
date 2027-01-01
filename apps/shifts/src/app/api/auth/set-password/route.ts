import { NextResponse } from 'next/server';
import { setPasswordWithOtpToken } from '@/lib/driver-auth-server';
import { DRIVER_REMEMBER_DAYS, setDriverSessionCookie } from '@/lib/driver-session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      otpToken?: string;
      password?: string;
    };
    const result = await setPasswordWithOtpToken(body.otpToken ?? '', body.password ?? '');
    setDriverSessionCookie(result.sessionToken, DRIVER_REMEMBER_DAYS);
    return NextResponse.json({
      ok: true,
      driverName: result.driverName,
      phone: result.phone,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Parola kaydedilemedi';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
