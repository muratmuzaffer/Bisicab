import type { ParsedShiftRow } from './types';
import {
  buildSlotLabel,
  resolveShiftTimes,
  slotFromToken,
} from './shift-styles';

/**
 * Gün başlık satırını bulur: 1..31 arası en az 28 farklı gün numarası içeren
 * en üstteki satır. (Farklı PDF şablonlarında başlığın y konumu değişebiliyor.)
 */
function findDayHeader(items: TextItem[]): { day: number; x: number }[] {
  const numeric = items
    .filter((i) => /^\d{1,2}$/.test(i.str))
    .map((i) => ({ day: parseInt(i.str, 10), x: i.x, y: i.y }))
    .filter((i) => i.day >= 1 && i.day <= 31)
    .sort((a, b) => b.y - a.y);

  const clusters: { y: number; items: typeof numeric }[] = [];
  for (const it of numeric) {
    const cluster = clusters.find((c) => Math.abs(c.y - it.y) <= 5);
    if (cluster) cluster.items.push(it);
    else clusters.push({ y: it.y, items: [it] });
  }

  for (const cluster of clusters.sort((a, b) => b.y - a.y)) {
    const byDay = new Map<number, number>();
    for (const it of cluster.items) if (!byDay.has(it.day)) byDay.set(it.day, it.x);
    if (byDay.size >= 28) {
      return [...byDay.entries()].map(([day, x]) => ({ day, x })).sort((a, b) => a.day - b.day);
    }
  }
  return [];
}

/** "B1 VARDİYASI (10:00-18:00)" gibi lejant satırlarından slot saatlerini okur. */
function parseSlotLegend(items: TextItem[]): Record<string, { start: string; end: string; hours: 4 | 8 }> {
  const result: Record<string, { start: string; end: string; hours: 4 | 8 }> = {};
  const re = /^([A-Z]\d?)\s+VARD[İI]YAS[Iİ]\s*\(\s*(\d{1,2}[:.]\d{2})\s*[-–]\s*(\d{1,2}[:.]\d{2})\s*\)/i;
  for (const item of items) {
    const m = item.str.match(re);
    if (!m) continue;
    const start = m[2]!.replace('.', ':').padStart(5, '0');
    const end = m[3]!.replace('.', ':').padStart(5, '0');
    const toMin = (t: string) => parseInt(t.slice(0, 2), 10) * 60 + parseInt(t.slice(3), 10);
    const hoursRaw = (toMin(end) - toMin(start)) / 60;
    result[m[1]!.toUpperCase()] = { start, end, hours: hoursRaw <= 6 ? 4 : 8 };
  }
  return result;
}

interface TextItem {
  str: string;
  x: number;
  y: number;
  page: number;
}

export async function parseBisiCabPdfWithPositions(
  buffer: Buffer,
  year: number,
  month: number
): Promise<ParsedShiftRow[]> {
  await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(buffer);
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true, verbosity: 0 }).promise;

  const allItems: TextItem[] = [];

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

  const dayCols = findDayHeader(allItems.filter((i) => i.page === 1));

  if (dayCols.length < 28) {
    throw new Error('PDF tablo başlığı okunamadı');
  }

  const slotLegend = parseSlotLegend(allItems);

  function xToDay(x: number): number | null {
    let best: number | null = null;
    let bestDist = Infinity;
    for (const col of dayCols) {
      const dist = Math.abs(col.x - x);
      if (dist < bestDist) {
        bestDist = dist;
        best = col.day;
      }
    }
    return bestDist <= 14 ? best : null;
  }

  const sicilRows = allItems.filter((i) => i.page === 1 && /^57\d{2}$/.test(i.str));
  const rows: ParsedShiftRow[] = [];
  const daysInMonth = new Date(year, month, 0).getDate();

  for (const sicil of sicilRows) {
    const rowItems = allItems
      .filter((i) => i.page === sicil.page && Math.abs(i.y - sicil.y) <= 4 && i.x >= 50 && i.str !== sicil.str)
      .sort((a, b) => a.x - b.x);

    const nameParts = rowItems.filter(
      (i) =>
        i.x < 145 &&
        !/^[-–—]+$/.test(i.str) &&
        !/^\d{2,}s$/.test(i.str) &&
        !/^[FBSDO]\*?\d?$/.test(i.str) &&
        !/^[FB]\d+$/.test(i.str) &&
        !/^(4|8)s$/.test(i.str) &&
        !/Vardiyasi|Toplam|GUNLUK/i.test(i.str)
    );
    const driverName = nameParts
      .map((i) => i.str.replace(/[-–—]+$/g, ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!driverName || driverName.length < 2 || /Vardiyasi|Toplam|GUNLUK/i.test(driverName)) continue;

    const dayCells = new Map<number, { slot?: string; hours?: 4 | 8 }>();

    for (const item of rowItems) {
      if (item.x < 145) continue;
      const day = xToDay(item.x);
      if (!day || day > daysInMonth) continue;

      if (/^[-–—]+$/.test(item.str) || item.str === '-') {
        dayCells.set(day, {});
        continue;
      }

      const slotInfo = slotFromToken(item.str);
      if (slotInfo) {
        const cell = dayCells.get(day) ?? {};
        cell.slot = slotInfo.slot;
        if (cell.hours === undefined) {
          cell.hours = slotLegend[slotInfo.slot]?.hours ?? slotInfo.hours;
        }
        dayCells.set(day, cell);
        continue;
      }

      if (/^(4|8)s$/.test(item.str)) {
        const cell = dayCells.get(day) ?? {};
        cell.hours = item.str.startsWith('8') ? 8 : 4;
        dayCells.set(day, cell);
      }
    }

    for (const [day, cell] of dayCells.entries()) {
      if (!cell.slot) continue;
      const legend = slotLegend[cell.slot] ?? slotLegend[cell.slot.replace('*', '')];
      const durationHours =
        cell.hours ?? legend?.hours ?? slotFromToken(cell.slot)?.hours ?? 8;
      // PDF'in kendi lejantı (ör. "B1 VARDİYASI (10:00-18:00)") varsayılan saatlerden önceliklidir.
      const times =
        legend && legend.hours === durationHours ? legend : resolveShiftTimes(cell.slot, durationHours);
      const shiftDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      rows.push({
        driverName,
        shiftDate,
        startTime: times.start,
        endTime: times.end,
        durationHours,
        slotLabel: buildSlotLabel(cell.slot, durationHours),
      });
    }
  }

  return rows;
}

export function detectMonthYearFromPdfText(text: string): { year: number; month: number } | null {
  const normalized = text
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');

  const months = [
    'ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran',
    'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik',
  ];

  for (let i = 0; i < months.length; i++) {
    const re = new RegExp(`${months[i]}\\s*(\\d{4})`, 'i');
    const m = normalized.match(re);
    if (m) return { month: i + 1, year: parseInt(m[1]!, 10) };
  }
  return null;
}
