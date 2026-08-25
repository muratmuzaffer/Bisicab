import fs from 'node:fs';
import { parseBisiCabPdfWithPositions } from '../src/lib/pdf-grid-parser';

const path =
  process.argv[2] ??
  'C:/Users/ma727/OneDrive/Masaüstü/BisiCab Agustos 2026 Vardiya Listesi.pdf';

async function main() {
  const buffer = fs.readFileSync(path);
  const rows = await parseBisiCabPdfWithPositions(buffer, 2026, 8);
  const day23 = rows
    .filter((r) => r.shiftDate === '2026-08-23')
    .sort((a, b) => a.driverName.localeCompare(b.driverName));

  console.log('Day 23 total:', day23.length);
  for (const r of day23) {
    console.log(`${r.driverName} | ${r.slotLabel} | ${r.startTime}-${r.endTime}`);
  }
  console.log('\nS/S* on 23:', day23.filter((r) => r.slotLabel?.startsWith('S')).length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
