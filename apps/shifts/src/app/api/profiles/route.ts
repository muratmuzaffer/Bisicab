import { NextResponse } from 'next/server';
import { denyWithoutDriverAccess } from '@/lib/driver-access';
import { fetchAvatarMap } from '@/lib/profile-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await denyWithoutDriverAccess();
  if (denied) return denied;

  try {
    const avatars = await fetchAvatarMap();
    return NextResponse.json({ avatars });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Profiller yüklenemedi';
    return NextResponse.json({ error: message, avatars: {} }, { status: 500 });
  }
}
