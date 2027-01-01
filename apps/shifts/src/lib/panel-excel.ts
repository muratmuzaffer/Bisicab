import ExcelJS from 'exceljs';
import { excelBoardingColumns } from './panel-stops';
import { formatDateTrDots, formatPriceTr, todayIsoDateIstanbul } from './panel-utils';

type BoardingExcelRow = {
  tripDate: string;
  personnelName: string;
  boardingStop: string;
  alightingStop: string;
  offRoute: string | null;
  women: number;
  men: number;
  children: number;
  paymentMethod: string;
  priceTry: number;
};

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1F4E79' },
};
const HEADER_FONT: Partial<ExcelJS.Font> = {
  bold: true,
  color: { argb: 'FFFFFFFF' },
  name: 'Calibri',
  size: 11,
};
const BODY_FONT: Partial<ExcelJS.Font> = {
  name: 'Calibri',
  size: 11,
  color: { argb: 'FF000000' },
};
const WHITE_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFFFFFF' },
};
const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFB4B4B4' } },
  left: { style: 'thin', color: { argb: 'FFB4B4B4' } },
  bottom: { style: 'thin', color: { argb: 'FFB4B4B4' } },
  right: { style: 'thin', color: { argb: 'FFB4B4B4' } },
};

function upperTr(value: string): string {
  return value.trim().toLocaleUpperCase('tr-TR');
}

function styleHeaderCell(cell: ExcelJS.Cell): void {
  cell.fill = HEADER_FILL;
  cell.font = HEADER_FONT;
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  cell.border = THIN_BORDER;
}

function uniqueSheetName(workbook: ExcelJS.Workbook, base: string): string {
  const clipped = base.slice(0, 31) || 'Sayfa';
  if (!workbook.getWorksheet(clipped)) return clipped;
  for (let i = 2; i < 100; i++) {
    const suffix = ` (${i})`;
    const name = `${clipped.slice(0, 31 - suffix.length)}${suffix}`;
    if (!workbook.getWorksheet(name)) return name;
  }
  return `${clipped.slice(0, 28)}_${Date.now().toString(36).slice(-3)}`;
}

/**
 * A PERSONEL | B BİNİŞ | C İNİŞ | D GÜZERGAH DIŞI |
 * E–G YOLCU SAYISI | H ÖDEME YÖNTEMİ | I FİYAT
 */
function addDaySheet(
  workbook: ExcelJS.Workbook,
  dayIso: string,
  rows: BoardingExcelRow[]
): void {
  const dayLabel = formatDateTrDots(dayIso);
  const sheet = workbook.addWorksheet(uniqueSheetName(workbook, dayLabel), {
    views: [{ state: 'frozen', ySplit: 2, showGridLines: true }],
    properties: { defaultRowHeight: 18 },
  });

  const widths = [22, 20, 20, 36, 10, 10, 10, 16, 12];
  widths.forEach((w, i) => {
    sheet.getColumn(i + 1).width = w;
  });

  sheet.mergeCells('E1:G1');
  const headersRow1: Array<{ col: number; value: string }> = [
    { col: 1, value: 'PERSONEL' },
    { col: 2, value: 'BİNİŞ' },
    { col: 3, value: 'İNİŞ' },
    { col: 4, value: 'GÜZERGAH DIŞI' },
    { col: 5, value: 'YOLCU SAYISI' },
    { col: 8, value: 'ÖDEME YÖNTEMİ' },
    { col: 9, value: 'FİYAT' },
  ];
  for (let col = 1; col <= 9; col++) {
    styleHeaderCell(sheet.getCell(1, col));
  }
  for (const h of headersRow1) {
    sheet.getCell(1, h.col).value = h.value;
  }
  sheet.mergeCells('A1:A2');
  sheet.mergeCells('B1:B2');
  sheet.mergeCells('C1:C2');
  sheet.mergeCells('D1:D2');
  sheet.mergeCells('H1:H2');
  sheet.mergeCells('I1:I2');
  sheet.getRow(1).height = 22;

  for (let col = 1; col <= 9; col++) {
    styleHeaderCell(sheet.getCell(2, col));
  }
  sheet.getCell(2, 5).value = 'KADIN';
  sheet.getCell(2, 6).value = 'ERKEK';
  sheet.getCell(2, 7).value = 'ÇOCUK';
  sheet.getRow(2).height = 18;

  rows.forEach((row, index) => {
    const r = 3 + index;
    const cols = excelBoardingColumns(row);
    const data: Array<{ col: number; value: string | number; align?: 'left' | 'center' | 'right' }> = [
      { col: 1, value: row.personnelName.trim(), align: 'left' },
      { col: 2, value: cols.boarding ? upperTr(cols.boarding) : '', align: 'center' },
      { col: 3, value: cols.alighting ? upperTr(cols.alighting) : '', align: 'center' },
      {
        col: 4,
        value: cols.offRoute,
        align: 'center',
      },
      { col: 5, value: row.women || '', align: 'center' },
      { col: 6, value: row.men || '', align: 'center' },
      { col: 7, value: row.children || '', align: 'center' },
      {
        col: 8,
        value: (row.paymentMethod || 'ONAYLANDI').toLocaleUpperCase('tr-TR'),
        align: 'left',
      },
      { col: 9, value: `₺ ${formatPriceTr(row.priceTry)}`, align: 'left' },
    ];

    for (let col = 1; col <= 9; col++) {
      const cell = sheet.getCell(r, col);
      cell.fill = WHITE_FILL;
      cell.border = THIN_BORDER;
      cell.font = BODY_FONT;
    }
    for (const item of data) {
      const cell = sheet.getCell(r, item.col);
      cell.value = item.value === '' ? null : item.value;
      cell.alignment = { vertical: 'middle', horizontal: item.align ?? 'left' };
    }
    sheet.getRow(r).height = 18;
  });

  if (rows.length === 0) {
    sheet.mergeCells('A3:I3');
    const empty = sheet.getCell('A3');
    empty.value = 'Bu tarih için kayıt yok.';
    empty.font = { ...BODY_FONT, italic: true, color: { argb: 'FF666666' } };
    empty.alignment = { horizontal: 'center', vertical: 'middle' };
  }
}

/**
 * Tek Excel dosyası: her gün için ayrı sekme (DD.MM.YYYY).
 */
export async function boardingsToXlsxBuffer(rows: BoardingExcelRow[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Bisicab';
  workbook.title = 'GÜNLÜK BİNİŞ VERİLERİ';
  workbook.created = new Date();

  const byDay = new Map<string, BoardingExcelRow[]>();
  for (const row of rows) {
    const day = row.tripDate?.trim();
    if (!day) continue;
    const list = byDay.get(day);
    if (list) list.push(row);
    else byDay.set(day, [row]);
  }

  const days = [...byDay.keys()].sort((a, b) => a.localeCompare(b));
  if (days.length === 0) {
    addDaySheet(workbook, todayIsoDateIstanbul(), []);
  } else {
    for (const day of days) {
      addDaySheet(workbook, day, byDay.get(day) ?? []);
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
