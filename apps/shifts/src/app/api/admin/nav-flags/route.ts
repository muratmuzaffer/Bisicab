import { NextResponse } from 'next/server';
import { isAdminAuthed } from '@/lib/admin-auth';
import { getNavFlags, setNavFlags } from '@/lib/nav-flags-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }
  try {
    const flags = await getNavFlags();
    return NextResponse.json({ flags }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Menü ayarları okunamadı';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { flags?: unknown };
    const flags = await setNavFlags(body.flags);
    return NextResponse.json({ flags }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Kaydedilemedi';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
