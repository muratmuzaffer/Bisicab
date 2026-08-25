import fs from 'node:fs';

const path =
  'C:/Users/ma727/OneDrive/Masaüstü/BisiCab Agustos 2026 Vardiya Listesi.pdf';

async function main() {
  await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(path)), useSystemFonts: true }).promise;

  const allItems: Array<{ str: string; x: number; y: number }> = [];
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  for (const it of content.items) {
    if (!('str' in it) || !it.str.trim()) continue;
    allItems.push({
      str: it.str.trim(),
      x: Math.round((it as { transform: number[] }).transform[4] ?? 0),
      y: Math.round((it as { transform: number[] }).transform[5] ?? 0),
    });
  }

  const dayCols = allItems
    .filter((i) => i.y >= 540 && i.y <= 550 && /^\d{1,2}$/.test(i.str))
    .map((i) => ({ day: parseInt(i.str, 10), x: i.x }));

  function xToDay(x: number): number | null {
    let best: number | null = null;
    let bestDist = Infinity;
    for (const col of dayCols) {
      const dist = Math.abs(col.x - x);
      if (dist < bestDist) { bestDist = dist; best = col.day; }
    }
    return bestDist <= 14 ? best : null;
  }

  const stats: Record<string, { '4s': number; '8s': number; none: number }> = {};

  for (const sicil of allItems.filter((i) => /^57\d{2}$/.test(i.str))) {
    const rowItems = allItems
      .filter((i) => Math.abs(i.y - sicil.y) <= 4 && i.x >= 140)
      .sort((a, b) => a.x - b.x);

    const dayCells = new Map<number, { slot?: string; hours?: 4 | 8 }>();

    for (const item of rowItems) {
      const day = xToDay(item.x);
      if (!day) continue;

      if (/^[FBSDO]\*?\d?$/.test(item.str) || /^S1$/.test(item.str) || /^[FB]\d+$/.test(item.str)) {
        const cell = dayCells.get(day) ?? {};
        cell.slot = item.str;
        cell.hours = cell.hours ?? (item.str.match(/^O|F1|^F$/) ? 4 : 8);
        dayCells.set(day, cell);
      } else if (/^(4|8)s$/.test(item.str)) {
        const cell = dayCells.get(day) ?? {};
        cell.hours = item.str.startsWith('8') ? 8 : 4;
        dayCells.set(day, cell);
      }
    }

    // OLD buggy logic
    const dayCellsBug = new Map<number, { slot?: string; hours?: 4 | 8 }>();
    for (const item of rowItems) {
      const day = xToDay(item.x);
      if (!day) continue;
      if (/^[FBSDO]\*?\d?$/.test(item.str) || /^S1$/.test(item.str) || /^[FB]\d+$/.test(item.str)) {
        const cell = dayCellsBug.get(day) ?? {};
        cell.slot = item.str;
        cell.hours = item.str.match(/^O|F1|^F$/) ? 4 : 8;
        dayCellsBug.set(day, cell);
      } else if (/^(4|8)s$/.test(item.str)) {
        const cell = dayCellsBug.get(day) ?? {};
        cell.hours = item.str.startsWith('8') ? 8 : 4;
        dayCellsBug.set(day, cell);
      }
    }

    for (const [day, cell] of dayCells.entries()) {
      if (!cell.slot || !/^[SDOB\*]/.test(cell.slot.replace('*','')) && !/^S1$/.test(cell.slot)) continue;
      if (!['S','S1','D','B','B*','S*','O'].includes(cell.slot)) continue;
      const key = cell.slot;
      stats[key] ??= { '4s': 0, '8s': 0, none: 0 };
      if (cell.hours === 4) stats[key]['4s']++;
      else if (cell.hours === 8) stats[key]['8s']++;
      else stats[key].none++;
    }
  }

  console.log('With fix (preserve 4s/8s):', stats);

  // Show mismatches with old logic
  let bugs = 0;
  for (const sicil of allItems.filter((i) => /^57\d{2}$/.test(i.str))) {
    const rowItems = allItems.filter((i) => Math.abs(i.y - sicil.y) <= 4 && i.x >= 140);
    const dayCellsBug = new Map<number, { slot?: string; hours?: 4 | 8 }>();
    for (const item of rowItems) {
      const day = xToDay(item.x);
      if (!day) continue;
      if (/^[FBSDO]\*?\d?$/.test(item.str) || /^S1$/.test(item.str)) {
        const cell = dayCellsBug.get(day) ?? {};
        cell.slot = item.str;
        cell.hours = ['O','F1'].includes(item.str.replace('*','')) ? 4 : 8;
        dayCellsBug.set(day, cell);
      } else if (/^(4|8)s$/.test(item.str)) {
        const cell = dayCellsBug.get(day) ?? {};
        cell.hours = item.str.startsWith('8') ? 8 : 4;
        dayCellsBug.set(day, cell);
      }
    }
    for (const [day, cell] of dayCellsBug) {
      if (cell.slot === 'B' && cell.hours === 8) {
        const has4 = rowItems.some(i => xToDay(i.x) === day && i.str === '4s');
        if (has4) bugs++;
      }
    }
  }
  console.log('B marked 8s but has 4s in column (bug count):', bugs);
}

main();
