import fs from 'node:fs';
import path from 'node:path';
import { parseBisiCabPdfWithPositions } from '../src/lib/pdf-grid-parser';

async function main() {
  const pdfPath = process.argv[2] ?? path.join(process.env.TEMP ?? '/tmp', 'bisicab-aug.pdf');
  const buf = fs.readFileSync(pdfPath);
  const rows = await parseBisiCabPdfWithPositions(buf, 2026, 8);

  const byName = new Map<string, { hours: number; count: number; days: string[] }>();
  for (const r of rows) {
    const cur = byName.get(r.driverName) ?? { hours: 0, count: 0, days: [] };
    cur.hours += r.durationHours;
    cur.count += 1;
    cur.days.push(`${r.shiftDate.slice(8)}:${r.slotLabel}:${r.durationHours}`);
    byName.set(r.driverName, cur);
  }

  for (const name of ['Murat MUZAFFER', 'Omer GULAYLAR', 'Emre ERKILETLIOGLU', 'Batuhan BAYTAK']) {
    const row = byName.get(name);
    console.log(`PDF ${name}: ${row?.hours ?? 0}h / ${row?.count ?? 0} shifts`);
    console.log((row?.days ?? []).sort().join(' | '));
  }

  console.log('--- PDF ranking ---');
  [...byName.entries()]
    .map(([n, v]) => ({ n, h: v.hours, c: v.count }))
    .sort((a, b) => b.h - a.h || a.n.localeCompare(b.n, 'tr'))
    .forEach((r) => console.log(`${r.h}h ${r.c} ${r.n}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
