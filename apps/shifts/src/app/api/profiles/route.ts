import { NextResponse } from 'next/server';
import { fetchAvatarMap } from '@/lib/profile-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const avatars = await fetchAvatarMap();
    return NextResponse.json({ avatars });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Profiller yüklenemedi';
    return NextResponse.json({ error: message, avatars: {} }, { status: 500 });
  }
}
