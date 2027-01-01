import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSignedGrant } from '@/lib/signed-cookie';
import { PANEL_ADMIN_COOKIE, PANEL_ADMIN_PASSWORD } from '@/lib/panel-admin-auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { password?: string };
  const password = body.password?.trim() ?? '';

  if (password !== PANEL_ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Şifre hatalı' }, { status: 401 });
  }

  cookies().set(PANEL_ADMIN_COOKIE, createSignedGrant(PANEL_ADMIN_COOKIE, 60 * 60 * 12), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 12,
    path: '/',
  });

  return NextResponse.json({ ok: true });
}
