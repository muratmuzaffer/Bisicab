import fs from 'node:fs';

const path =
  process.argv[2] ??
  'C:/Users/ma727/OneDrive/Masaüstü/BisiCab Agustos 2026 Vardiya Listesi.pdf';

async function main() {
  await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const buffer = fs.readFileSync(path);
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true }).promise;

  const allItems: Array<{ str: string; x: number; y: number; page: number }> = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    for (const it of content.items) {
      if (!('str' in it) || !it.str.trim()) continue;
      allItems.push({
        str: it.str.trim(),
        x: Math.round((it as { transform: number[] }).transform[4] ?? 0),
        y: Math.round((it as { transform: number[] }).transform[5] ?? 0),
        page: p,
      });
    }
  }

  const dayCols = allItems
    .filter((i) => i.page === 1 && i.y >= 540 && i.y <= 550 && /^\d{1,2}$/.test(i.str))
    .map((i) => ({ day: parseInt(i.str, 10), x: i.x }))
    .sort((a, b) => a.day - b.day);

  const day23x = dayCols.find((c) => c.day === 23)?.x;
  console.log('Day 23 column x:', day23x);

  // Batuhan row
  const batuhan = allItems.find((i) => i.str === '5715' || i.page === 1 && i.str === '5714');
  const sicils = allItems.filter((i) => i.page === 1 && /^57\d{2}$/.test(i.str));

  for (const target of ['Batuhan', 'Muhsin', 'Elif KIRKPINAR']) {
    const nameItem = allItems.find((i) => i.page === 1 && i.str === target);
    if (!nameItem) continue;
    const row = allItems
      .filter((i) => i.page === nameItem.page && Math.abs(i.y - nameItem.y) <= 4 && i.x >= 140)
      .sort((a, b) => a.x - b.x);
    console.log(`\n=== ${target} (y=${nameItem.y}) ===`);
    for (const item of row) {
      let best = dayCols[0]!;
      let bestDist = Infinity;
      for (const c of dayCols) {
        const d = Math.abs(c.x - item.x);
        if (d < bestDist) { bestDist = d; best = c; }
      }
      console.log(`  x=${item.x} day=${bestDist <= 14 ? best.day : '?'} dist=${bestDist} "${item.str}"`);
    }
  }

  // All B slot rows - find items with str exactly "B" or "B*" and show nearby tokens same day column
  const bItems = allItems.filter((i) => i.page === 1 && /^B\*?$/.test(i.str));
  console.log('\nSample B cells with same-row tokens:');
  for (const b of bItems.slice(0, 8)) {
    const row = allItems
      .filter((i) => i.page === b.page && Math.abs(i.y - b.y) <= 4 && i.x >= 140)
      .sort((a, b) => a.x - b.x);
    const day = dayCols.find((c) => Math.abs(c.x - b.x) <= 14)?.day;
    const sameCol = row.filter((i) => Math.abs(i.x - b.x) <= 20);
    console.log(`  day ${day} @ x=${b.x}:`, sameCol.map((i) => `${i.str}@${i.x}`));
  }

  // Footer legend lines
  const legend = allItems.filter((i) => i.page === 1 && /Vardiyasi/i.test(i.str));
  console.log('\nLegend items:', legend.map((i) => i.str).slice(0, 10));

  // Page 2/3 summary hours
  const summary = allItems.filter((i) => i.page >= 2 && /Vardiyasi|08:00|12:00|4s|8s/i.test(i.str));
  console.log('\nSummary page snippets:', summary.slice(0, 20).map((i) => `[p${i.page}] ${i.str}`));
}

main().catch(console.error);
