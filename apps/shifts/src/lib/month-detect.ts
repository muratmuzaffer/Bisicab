const MONTH_NAMES_ASCII = [
  'ocak',
  'subat',
  'mart',
  'nisan',
  'mayis',
  'haziran',
  'temmuz',
  'agustos',
  'eylul',
  'ekim',
  'kasim',
  'aralik',
];

export function normalizeTrAscii(text: string): string {
  return text
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
    .replace(/\u0307/g, '');
}

/** PDF metni veya dosya adından ay/yıl çıkarır. */
export function detectMonthYear(
  text: string,
  filename?: string | null,
  fallbackYear: number = new Date().getFullYear()
): { year: number; month: number; source: 'text' | 'filename' } | null {
  const normalizedText = normalizeTrAscii(text);
  const fromText = detectFromString(normalizedText);
  if (fromText) return { ...fromText, source: 'text' };

  const normalizedName = filename ? normalizeTrAscii(filename) : '';
  if (normalizedName) {
    const fromName = detectFromString(normalizedName);
    if (fromName) return { ...fromName, source: 'filename' };
  }

  // Yıl yazmayan çizelgeler (ör. "BİSİCAB ARALIK VARDİYA PLANI"): sadece ay adı.
  const monthOnlyText = detectMonthOnly(normalizedText);
  if (monthOnlyText) return { year: fallbackYear, month: monthOnlyText, source: 'text' };
  const monthOnlyName = normalizedName ? detectMonthOnly(normalizedName) : null;
  if (monthOnlyName) return { year: fallbackYear, month: monthOnlyName, source: 'filename' };

  return null;
}

function detectMonthOnly(normalized: string): number | null {
  for (let i = 0; i < MONTH_NAMES_ASCII.length; i++) {
    if (new RegExp(`(^|[^a-z])${MONTH_NAMES_ASCII[i]}([^a-z]|$)`).test(normalized)) return i + 1;
  }
  return null;
}

/** BisiCab grid formatındaki vardiya PDF'lerini tanır (eski ve yeni şablon). */
export function isBisiCabVardiyaText(text: string): boolean {
  const n = normalizeTrAscii(text);
  return /bisicab\s*(personel\s*)?vardiya/.test(n) || (/bisicab/.test(n) && /vardiya\s*plani/.test(n));
}

function detectFromString(normalized: string): { year: number; month: number } | null {
  for (let i = 0; i < MONTH_NAMES_ASCII.length; i++) {
    const re = new RegExp(`${MONTH_NAMES_ASCII[i]}[^0-9]*(20\\d{2})(?!\\d)`, 'i');
    const m = normalized.match(re);
    if (m) return { month: i + 1, year: parseInt(m[1]!, 10) };
  }

  const iso = normalized.match(/(\d{4})[-_/](\d{1,2})/);
  if (iso) {
    const year = parseInt(iso[1]!, 10);
    const month = parseInt(iso[2]!, 10);
    if (month >= 1 && month <= 12) return { year, month };
  }

  return null;
}
