import fs from 'node:fs';
import pdf from 'pdf-parse';
import { parseBisiCabPdfWithPositions } from '../src/lib/pdf-grid-parser';

const path =
  process.argv[2] ??
  'C:/Users/ma727/OneDrive/Masaüstü/BisiCab Agustos 2026 Vardiya Listesi.pdf';

async function main() {
  const buffer = fs.readFileSync(path);

  await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true }).promise;

  const page = await doc.getPage(1);
  const ops = await page.getOperatorList();
  console.log('operator count', ops.fnArray.length);

  const content = await page.getTextContent();
  const colored: Array<{ str: string; x: number; y: number; color?: string }> = [];

  for (const it of content.items) {
    if (!('str' in it) || !it.str.trim()) continue;
    const item = it as {
      str: string;
      transform: number[];
      color?: string;
      fontName?: string;
      hasEOL?: boolean;
    };
    colored.push({
      str: item.str.trim(),
      x: Math.round(item.transform[4] ?? 0),
      y: Math.round(item.transform[5] ?? 0),
      color: (item as { color?: string }).color,
    });
  }

  // Unique slot tokens at grid positions
  const slotTokens = new Map<string, number>();
  for (const c of colored) {
    if (c.x >= 145 && /^[A-Z\*0-9s-]+$/.test(c.str) && c.str.length <= 4) {
      slotTokens.set(c.str, (slotTokens.get(c.str) ?? 0) + 1);
    }
  }
  console.log('grid tokens:', Object.fromEntries([...slotTokens.entries()].sort((a,b)=>b[1]-a[1])));

  // PDF footer legend
  const parsed = await pdf(buffer);
  console.log('\n--- PDF legend tail ---');
  console.log(parsed.text.slice(-1200));

  const rows = await parseBisiCabPdfWithPositions(buffer, 2026, 8);
  const special = rows.filter((r) => !/^F1|B1/.test(r.slotLabel ?? ''));
  console.log('\nParsed special slots sample:', special.slice(0, 15).map(r => `${r.shiftDate} ${r.driverName} ${r.slotLabel} ${r.startTime}-${r.endTime}`));

  // Compare: items with S* near y positions
  const starItems = colored.filter((c) => c.str.includes('*') || ['D','O','S','B'].includes(c.str));
  console.log('\nSpecial char items count', starItems.length);
  console.log(starItems.slice(0, 30));
}

main();
