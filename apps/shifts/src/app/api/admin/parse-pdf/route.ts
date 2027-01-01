import { NextResponse } from 'next/server';
import pdf from 'pdf-parse';
import { parseShiftText } from '@/lib/schedule-data';
import { isAdminAuthed } from '@/lib/admin-auth';
import {
  isDateHeaderPlanPdf,
  parseBisiCabPdfWithPositions,
  parseDateHeaderPlanPdf,
} from '@/lib/pdf-grid-parser';
import { dedupeParsedRows } from '@/lib/dedupe';
import { detectMonthYear } from '@/lib/month-detect';
import { extractPdfPlainText } from '@/lib/pdf-load';

function isBisiCabVardiyaPdf(text: string, fileName?: string): boolean {
  if (/BisiCab\s*(Personel\s*)?Vardiya/i.test(text)) return true;
  // Metin çıkarma kısmi kalsa bile dosya adına bak
  if (fileName && /bisicab|vardiya/i.test(fileName)) return true;
  return false;
}

async function readPdfText(buffer: Buffer): Promise<string> {
  try {
    const parsed = await pdf(buffer);
    if (parsed.text?.trim()) return parsed.text;
  } catch {
    /* pdf-parse eski motor; bozuk XRef’te sık düşer */
  }
  return extractPdfPlainText(buffer);
}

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
    const text = await readPdfText(buffer);
    const detected = detectMonthYear(text, file.name);
    const year = detected?.year ?? formYear ?? new Date().getFullYear();
    const month = detected?.month ?? formMonth ?? new Date().getMonth() + 1;

    const isDatePlan = isDateHeaderPlanPdf(text);
    const useGrid = isDatePlan || isBisiCabVardiyaPdf(text, file.name);
    const rawRows = isDatePlan
      ? await parseDateHeaderPlanPdf(buffer, year, month)
      : useGrid
        ? await parseBisiCabPdfWithPositions(buffer, year, month)
        : parseShiftText(text, year, month);
    const rows = dedupeParsedRows(rawRows);

    return NextResponse.json({
      rows,
      year,
      month,
      detectedFromPdf: Boolean(detected),
      detectedSource: detected?.source ?? null,
      driverCount: new Set(rows.map((r) => r.driverName)).size,
      removedDuplicates: rawRows.length - rows.length,
      parser: useGrid ? 'grid' : 'text',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'PDF parse failed' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
