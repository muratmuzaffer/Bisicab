import { NextResponse } from 'next/server';
import { createBoarding, listBoardings, updateBoarding } from '@/lib/panel-server';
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

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as CreateBoardingInput & { id?: string };
    const id = body.id?.trim();
    if (!id) {
      return NextResponse.json({ error: 'Kayıt id gerekli' }, { status: 400 });
    }
    const { id: _id, ...input } = body;
    const entry = await updateBoarding(id, input);
    return NextResponse.json({ boarding: entry });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Güncelleme başarısız';
    const status = /ait değil|bulunamadı/i.test(message) ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
