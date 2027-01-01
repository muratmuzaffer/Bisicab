import type { ParsedShiftRow } from './types';

const SLOT_TIMES: Record<string, { start: string; end: string; hours: 4 | 8 }> = {
  F1: { start: '16:30', end: '20:30', hours: 4 },
  F: { start: '16:30', end: '20:30', hours: 4 },
  B1: { start: '12:30', end: '20:30', hours: 8 },
  B: { start: '12:30', end: '20:30', hours: 8 },
  S1: { start: '12:30', end: '20:30', hours: 8 },
  S: { start: '12:30', end: '20:30', hours: 8 },
  D: { start: '12:30', end: '20:30', hours: 8 },
  O: { start: '16:30', end: '20:30', hours: 4 },
};

const SLOT_TOKEN = /^[FB]\d+$|^S1$|^S\*?$|^D$|^O$|^B\*?$/;

function slotFromToken(token: string): { slot: string; hours: 4 | 8 } | null {
  if (!SLOT_TOKEN.test(token)) return null;
  const base = token.replace('*', '');
  const hours = SLOT_TIMES[token]?.hours ?? SLOT_TIMES[base]?.hours ?? (token.startsWith('B') || token.startsWith('S') || token === 'D' ? 8 : 4);
  return { slot: token, hours };
}

interface TextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  page: number;
}

async function extractTextItems(buffer: Buffer): Promise<TextItem[]> {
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
        width: (it as { width: number }).width ?? 0,
        page: p,
      });
    }
  }

  return allItems;
}

const MONTH_ABBR_TR = ['oca', 'şub', 'mar', 'nis', 'may', 'haz', 'tem', 'ağu', 'eyl', 'eki', 'kas', 'ara'];
const DATE_HEADER = /^(\d{1,2})\.(Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara)$/i;

/** Başlığı "1.Oca 2.Oca ..." olan, sicil numarasız aylık plan tablosu mu? */
export function isDateHeaderPlanPdf(text: string): boolean {
  return /İSİM\s*-\s*SOYİSİM/.test(text) && /\d{1,2}\.(Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara)/.test(text);
}

export async function parseDateHeaderPlanPdf(
  buffer: Buffer,
  year: number,
  month: number
): Promise<ParsedShiftRow[]> {
  const items = await extractTextItems(buffer);
  const center = (i: TextItem) => i.x + i.width / 2;
  const daysInMonth = new Date(year, month, 0).getDate();
  const rows: ParsedShiftRow[] = [];

  for (const page of new Set(items.map((i) => i.page))) {
    const pageItems = items.filter((i) => i.page === page);
    const cols = pageItems.flatMap((i) => {
      const m = i.str.match(DATE_HEADER);
      return m ? [{ day: Number(m[1]), abbr: m[2]!.toLocaleLowerCase('tr-TR'), x: center(i), y: i.y }] : [];
    });
    if (cols.length === 0) continue;

    if (cols.some((c) => MONTH_ABBR_TR.indexOf(c.abbr) + 1 !== month)) {
      throw new Error('PDF başlığındaki ay, seçilen ayla uyuşmuyor');
    }
    if (new Set(cols.map((c) => c.day)).size !== daysInMonth) {
      throw new Error('PDF tablo başlığı okunamadı');
    }

    const headerY = cols[0]!.y;
    const firstColX = Math.min(...cols.map((c) => c.x));
    const colWidth = (Math.max(...cols.map((c) => c.x)) - firstColX) / (daysInMonth - 1);
    const tableItems = pageItems.filter((i) => i.y < headerY - 2);
    const slots = tableItems.filter((i) => slotFromToken(i.str));
    const names = tableItems.filter(
      (i) => center(i) < firstColX - colWidth / 2 && /\p{L}{2,}/u.test(i.str)
    );

    for (const item of slots) {
      const driverName = names
        .filter((n) => Math.abs(n.y - item.y) <= 3)
        .sort((a, b) => a.x - b.x)
        .map((n) => n.str)
        .join(' ')
        .replace(/\s+/g, ' ');
      const day = Math.round((center(item) - firstColX) / colWidth) + 1;
      if (!driverName || day < 1 || day > daysInMonth) {
        throw new Error('PDF vardiya hücresi bir sürücü veya günle eşleştirilemedi');
      }

      const { slot, hours } = slotFromToken(item.str)!;
      const times = SLOT_TIMES[slot] ?? SLOT_TIMES[slot.replace('*', '')];
      rows.push({
        driverName,
        shiftDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        startTime: times?.start,
        endTime: times?.end,
        durationHours: hours,
        slotLabel: `${slot} ${hours}s`,
      });
    }
  }

  if (rows.length === 0) throw new Error('PDF içinde vardiya bulunamadı');
  return rows;
}

export async function parseBisiCabPdfWithPositions(
  buffer: Buffer,
  year: number,
  month: number
): Promise<ParsedShiftRow[]> {
  const allItems = await extractTextItems(buffer);

  const dayCols = allItems
    .filter((i) => i.page === 1 && i.y >= 540 && i.y <= 550 && /^\d{1,2}$/.test(i.str))
    .map((i) => ({ day: parseInt(i.str, 10), x: i.x }))
    .sort((a, b) => a.day - b.day);

  if (dayCols.length < 28) {
    throw new Error('PDF tablo başlığı okunamadı');
  }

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
        cell.hours = slotInfo.hours;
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
      const times = SLOT_TIMES[cell.slot] ?? SLOT_TIMES[cell.slot.replace('*', '')];
      const durationHours = cell.hours ?? times?.hours ?? 4;
      const shiftDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      rows.push({
        driverName,
        shiftDate,
        startTime: times?.start,
        endTime: times?.end,
        durationHours,
        slotLabel: `${cell.slot} ${durationHours}s`,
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
