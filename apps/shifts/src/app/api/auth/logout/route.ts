import { NextResponse } from 'next/server';
import { clearDriverSessionCookie } from '@/lib/driver-session';

export const dynamic = 'force-dynamic';

export async function POST() {
  clearDriverSessionCookie();
  return NextResponse.json({ ok: true });
}
