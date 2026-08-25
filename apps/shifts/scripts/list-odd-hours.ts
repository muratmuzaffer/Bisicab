import fs from 'node:fs';
import path from 'node:path';
import { parseBisiCabPdfWithPositions } from '../src/lib/pdf-grid-parser';
import { defaultHoursForSlot, normalizeShiftTimes } from '../src/lib/shift-styles';

async function main() {
  const pdfPath = process.argv[2] ?? path.join(process.env.TEMP ?? '/tmp', 'bisicab-aug.pdf');
  const rows = await parseBisiCabPdfWithPositions(fs.readFileSync(pdfPath), 2026, 8);

  const odd = rows.filter((r) => {
    const slot = (r.slotLabel || '').split(' ')[0] || '';
    return r.durationHours !== defaultHoursForSlot(slot);
  });
  console.log('PDF non-default hours:', odd.length);
  for (const r of odd) {
    console.log(r.shiftDate, r.driverName, r.slotLabel, r.durationHours);
  }

  let broken = 0;
  let muratPdf = 0;
  let muratNorm = 0;
  for (const r of rows) {
    if (r.driverName === 'Murat MUZAFFER') muratPdf += r.durationHours;
    const n = normalizeShiftTimes({ ...r });
    if (r.driverName === 'Murat MUZAFFER') muratNorm += n.durationHours;
    if (n.durationHours !== r.durationHours) {
      broken += 1;
      console.log(
        'BREAK',
        r.shiftDate,
        r.driverName,
        `${r.slotLabel}/${r.durationHours}`,
        '->',
        `${n.slotLabel}/${n.durationHours}`
      );
    }
  }
  console.log('normalize breaks', broken);
  console.log('Murat PDF', muratPdf, 'after normalize', muratNorm);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
