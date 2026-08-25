import { NextResponse } from 'next/server';
import { loginWithPassword } from '@/lib/driver-auth-server';
import { setDriverSessionCookie } from '@/lib/driver-session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      phone?: string;
      password?: string;
      rememberMe?: boolean;
    };
    const result = await loginWithPassword(body.phone ?? '', body.password ?? '', {
      rememberMe: body.rememberMe !== false,
    });
    setDriverSessionCookie(result.sessionToken, result.sessionDays);
    return NextResponse.json({
      ok: true,
      driverName: result.driverName,
      phone: result.phone,
      rememberMe: body.rememberMe !== false,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Giriş başarısız';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
