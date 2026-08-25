/**
 * Ağustos PDF'ini yeniden parse edip yerel çizelgeyi günceller.
 * B1 4s gibi açık sürelerin 8s'e çevrilmemesi için normalize düzeltmesi sonrası çalıştır.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseBisiCabPdfWithPositions } from '../src/lib/pdf-grid-parser';
import { dedupeParsedRows } from '../src/lib/dedupe';
import { saveLocalSchedule } from '../src/lib/local-schedule-store';
import { normalizeShiftTimes } from '../src/lib/shift-styles';

async function main() {
  const pdfPath =
    process.argv[2] ?? path.join(process.env.TEMP ?? '/tmp', 'bisicab-aug.pdf');
  const year = 2026;
  const month = 8;
  const buffer = fs.readFileSync(pdfPath);
  const raw = await parseBisiCabPdfWithPositions(buffer, year, month);
  const rows = dedupeParsedRows(raw);

  const murat = rows.filter((r) => r.driverName === 'Murat MUZAFFER');
  const muratHours = murat.reduce((s, r) => s + r.durationHours, 0);
  console.log(`Parsed ${rows.length} rows; Murat ${murat.length} shifts / ${muratHours}h`);

  const aug2 = rows.filter((r) => r.shiftDate === '2026-08-02' && r.slotLabel?.startsWith('B1'));
  for (const r of aug2) {
    const n = normalizeShiftTimes({ ...r });
    console.log(
      'Aug2',
      r.driverName,
      r.slotLabel,
      r.durationHours,
      'normalize->',
      n.slotLabel,
      n.durationHours
    );
  }

  await saveLocalSchedule(
    year,
    month,
    `Ağustos ${year} Vardiya Çizelgesi`,
    rows,
    true,
    buffer,
    path.basename(pdfPath)
  );
  console.log('Saved local schedule data/schedules/2026-08.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
