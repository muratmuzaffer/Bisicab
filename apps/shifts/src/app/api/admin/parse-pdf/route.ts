import { NextResponse } from 'next/server';
import pdf from 'pdf-parse';
import { parseShiftText } from '@/lib/schedule-data';
import { isAdminAuthed } from '@/lib/admin-auth';
import { parseBisiCabPdfWithPositions } from '@/lib/pdf-grid-parser';
import { dedupeParsedRows } from '@/lib/dedupe';
import { detectMonthYear, isBisiCabVardiyaText as isBisiCabVardiyaPdf } from '@/lib/month-detect';

export async function POST(request: Request) {
  if (!isAdminAuthed()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get('file') as File | null;
  const formYear = parseInt(String(form.get('year')), 10);
  const formMonth = parseInt(String(form.get('month')), 10);

  if (!file) {
    return NextResponse.json({ error: 'file required' }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await pdf(buffer);
    const now = new Date();
    const fallbackYear = Number.isFinite(formYear) ? formYear : now.getFullYear();
    const detected = detectMonthYear(parsed.text, file.name, fallbackYear);
    const year = detected?.year ?? fallbackYear;
    const month = detected?.month ?? (Number.isFinite(formMonth) ? formMonth : now.getMonth() + 1);

    const rawRows = isBisiCabVardiyaPdf(parsed.text)
      ? await parseBisiCabPdfWithPositions(buffer, year, month)
      : parseShiftText(parsed.text, year, month);
    const rows = dedupeParsedRows(rawRows);

    return NextResponse.json({
      rows,
      year,
      month,
      detectedFromPdf: Boolean(detected),
      detectedSource: detected?.source ?? null,
      driverCount: new Set(rows.map((r) => r.driverName)).size,
      removedDuplicates: rawRows.length - rows.length,
      parser: isBisiCabVardiyaPdf(parsed.text) ? 'grid' : 'text',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'PDF parse failed' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
