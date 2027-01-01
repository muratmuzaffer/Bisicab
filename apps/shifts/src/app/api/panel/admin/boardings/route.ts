import { NextResponse } from 'next/server';
import { isPanelAdminAuthed } from '@/lib/panel-admin-auth';
import { boardingsToXlsxBuffer } from '@/lib/panel-excel';
import { deleteBoardings, listBoardings } from '@/lib/panel-server';
import { boardingsToCsv, todayIsoDateIstanbul } from '@/lib/panel-utils';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isPanelAdminAuthed()) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') ?? undefined;
    const format = searchParams.get('format');

    if (format === 'xlsx' || format === 'excel') {
      // Tek dosya, her gün ayrı sekme — tarih filtresi yok
      const allRows = await listBoardings();
      const buffer = await boardingsToXlsxBuffer(allRows);
      const filename = 'GUNLUK-BINIS-VERILERI.xlsx';
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const rows = await listBoardings(date || undefined);
    const day = date || todayIsoDateIstanbul();

    if (format === 'csv') {
      const csv = boardingsToCsv(rows);
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="binis-${day}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    return NextResponse.json(
      { boardings: rows },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Kayıtlar okunamadı';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!isPanelAdminAuthed()) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as { ids?: unknown };
    const ids = Array.isArray(body.ids)
      ? body.ids.filter((id): id is string => typeof id === 'string')
      : [];
    const deleted = await deleteBoardings(ids);
    return NextResponse.json(
      { ok: true, deleted },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Silinemedi';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
