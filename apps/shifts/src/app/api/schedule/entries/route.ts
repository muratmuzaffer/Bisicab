import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import {
  createEditorScheduleEntry,
  deleteEditorScheduleEntry,
  listMonthEntriesForEditor,
  requireScheduleEditorSession,
} from '@/lib/schedule-edit-server';
import type { ShiftDuration } from '@/lib/types';

export const dynamic = 'force-dynamic';

function bustScheduleCaches() {
  revalidatePath('/cizelge');
  revalidatePath('/degisim');
  revalidatePath('/ortak');
  revalidatePath('/pazar');
  revalidatePath('/vardiya-yaz');
  revalidatePath('/api/schedule');
}

export async function GET(request: Request) {
  try {
    requireScheduleEditorSession();
    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get('year') ?? '', 10);
    const month = parseInt(searchParams.get('month') ?? '', 10);
    if (!year || !month) {
      return NextResponse.json({ error: 'year and month required' }, { status: 400 });
    }
    const entries = await listMonthEntriesForEditor(year, month);
    return NextResponse.json(
      { entries },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Yetkisiz';
    const status = /yetki/i.test(message) ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      driverName?: string;
      shiftDate?: string;
      durationHours?: number;
      slot?: string;
    };
    const durationHours = body.durationHours as ShiftDuration;
    const entry = await createEditorScheduleEntry({
      driverName: body.driverName ?? '',
      shiftDate: body.shiftDate ?? '',
      durationHours,
      slot: body.slot,
    });
    bustScheduleCaches();
    return NextResponse.json(
      { entry },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Kayıt başarısız';
    const status = /yetki/i.test(message) ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { id?: string };
    await deleteEditorScheduleEntry(body.id ?? '');
    bustScheduleCaches();
    return NextResponse.json(
      { ok: true },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Silinemedi';
    const status = /yetki/i.test(message) ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
