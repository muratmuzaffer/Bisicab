import fs from 'node:fs';
import { parseBisiCabPdfWithPositions } from '../src/lib/pdf-grid-parser';

const path =
  process.argv[2] ??
  'C:/Users/ma727/OneDrive/Masaüstü/BisiCab Agustos 2026 Vardiya Listesi.pdf';

async function main() {
  const buffer = fs.readFileSync(path);
  const rows = await parseBisiCabPdfWithPositions(buffer, 2026, 8);

  for (const date of ['2026-08-23', '2026-08-30']) {
    console.log(`\n=== ${date} ===`);
    rows
      .filter((r) => r.shiftDate === date)
      .sort((a, b) => a.driverName.localeCompare(b.driverName))
      .forEach((r) => console.log(`${r.driverName} | ${r.slotLabel} | ${r.startTime}-${r.endTime}`));
  }

  const bySlot = new Map<string, Set<number>>();
  for (const r of rows) {
    const slot = r.slotLabel?.split(' ')[0] ?? '?';
    if (!bySlot.has(slot)) bySlot.set(slot, new Set());
    bySlot.get(slot)!.add(r.durationHours);
  }
  console.log('\n=== Duration hours per slot ===');
  for (const [slot, hours] of [...bySlot.entries()].sort()) {
    console.log(`${slot}: ${[...hours].sort().join(', ')}`);
  }
}

main().catch(console.error);
