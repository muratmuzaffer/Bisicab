import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSignedGrant } from '@/lib/signed-cookie';
import { ADMIN_COOKIE_NAME, isAdminAuthed, isAdminPassword } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

/** Sayfa yenilendiğinde tekrar şifre sormamak için oturum kontrolü */
export async function GET() {
  return NextResponse.json({ authed: isAdminAuthed() });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { password?: string };

  if (!isAdminPassword(body.password)) {
    return NextResponse.json({ error: 'Şifre hatalı' }, { status: 401 });
  }

  cookies().set(ADMIN_COOKIE_NAME, createSignedGrant(ADMIN_COOKIE_NAME, 60 * 60 * 8), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  cookies().delete(ADMIN_COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
