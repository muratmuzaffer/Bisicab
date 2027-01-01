import { NextResponse } from 'next/server';
import { getNavFlags } from '@/lib/nav-flags-server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/** Herkese açık — menü filtreleme (cache yok) */
export async function GET() {
  try {
    const flags = await getNavFlags();
    return NextResponse.json(
      { flags },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Menü ayarları okunamadı';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
