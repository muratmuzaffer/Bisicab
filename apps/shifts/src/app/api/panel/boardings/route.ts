import { NextResponse } from 'next/server';
import { createBoarding, listBoardings } from '@/lib/panel-server';
import type { CreateBoardingInput } from '@/lib/panel-types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') ?? undefined;
    const rows = await listBoardings(date || undefined);
    return NextResponse.json(
      { boardings: rows },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Kayıtlar okunamadı';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateBoardingInput;
    const entry = await createBoarding(body);
    return NextResponse.json({ boarding: entry });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Kayıt başarısız';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
