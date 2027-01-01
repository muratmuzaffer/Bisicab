import type { ShiftDuration, ShiftScheduleEntry } from './types';
import { namesMatch } from './utils';

/** BisiCab PDF özet sayfasındaki vardiya başlangıç saatleri. */
export const SLOT_START_TIMES: Record<string, string> = {
  S: '08:00',
  S1: '08:30',
  D: '09:30',
  B: '12:00',
  B1: '12:30',
  O: '13:30',
  F1: '16:30',
  F: '16:30',
};

export const SLOT_TOKEN = /^[FB]\d+\*?$|^S1$|^S\*?$|^D$|^O$|^B\*?$/;

export function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = h! * 60 + m! + minutes;
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export function defaultHoursForSlot(slot: string): ShiftDuration {
  const base = slot.replace('*', '');
  // B / B* = 12:00–16:00 (4s); O / F / F1 = 4s; diğerleri 8s
  if (base === 'O' || base === 'F1' || base === 'F' || base === 'B') return 4;
  return 8;
}

export function slotFromToken(token: string): { slot: string; hours: ShiftDuration } | null {
  if (!SLOT_TOKEN.test(token)) return null;
  return { slot: token, hours: defaultHoursForSlot(token) };
}

export function resolveShiftTimes(
  slot: string,
  hours: ShiftDuration
): { start: string; end: string; hours: ShiftDuration } {
  const base = slot.replace('*', '');
  const start = SLOT_START_TIMES[base] ?? SLOT_START_TIMES[slot] ?? (hours === 4 ? '16:30' : '12:30');
  return {
    start,
    end: addMinutesToTime(start, hours * 60),
    hours,
  };
}

export function buildSlotLabel(slot: string, hours: ShiftDuration): string {
  const bayram = slot.includes('*');
  const base = `${slot} ${hours}s`;
  return bayram ? `${base} · Bayram` : base;
}

export type ShiftVisualKind =
  | 'standard4'
  | 'standard8'
  | 'slotS'
  | 'slotD'
  | 'slotB'
  | 'slotO'
  | 'slotSStar'
  | 'slotBStar';

/** Gün detayı ve takvimde gösterim sırası. */
export const SHIFT_KIND_ORDER: ShiftVisualKind[] = [
  'slotSStar',
  'slotBStar',
  'slotS',
  'slotD',
  'slotB',
  'slotO',
  'standard8',
  'standard4',
];

export function getShiftVisualKind(
  slotLabel: string | null | undefined,
  durationHours: ShiftDuration
): ShiftVisualKind {
  const label = slotLabel ?? '';
  const slot = label.split(' ')[0] ?? '';
  const base = slot.replace('*', '');
  if (slot === 'S*') return 'slotSStar';
  if (slot === 'B*') return 'slotBStar';
  if (base === 'F1') return 'standard4';
  if (base === 'B1') return durationHours === 4 ? 'standard4' : 'standard8';
  if (label.includes('Bayram')) {
    if (base === 'B' || slot.startsWith('B')) return 'slotBStar';
    return 'slotSStar';
  }
  if (slot === 'S' || slot === 'S1') return 'slotS';
  if (slot === 'D') return 'slotD';
  if (slot === 'B') return 'slotB';
  if (slot === 'O') return 'slotO';
  return durationHours === 4 ? 'standard4' : 'standard8';
}

export function shiftKindLabel(kind: ShiftVisualKind): string {
  switch (kind) {
    case 'slotSStar':
      return 'S* bayram vardiyası (08:00)';
    case 'slotBStar':
      return 'B* bayram vardiyası (12:00)';
    case 'slotS':
      return 'S vardiyası (08:00)';
    case 'slotD':
      return 'D vardiyası (09:30)';
    case 'slotB':
      return 'B vardiyası (12:00)';
    case 'slotO':
      return 'O vardiyası (13:30)';
    case 'standard4':
      return '4 saat (F1)';
    case 'standard8':
      return '8 saat (B1)';
  }
}

export function shiftKindShortLabel(kind: ShiftVisualKind): string {
  switch (kind) {
    case 'slotSStar':
      return 'S*';
    case 'slotBStar':
      return 'B*';
    case 'slotS':
      return 'S';
    case 'slotD':
      return 'D';
    case 'slotB':
      return 'B';
    case 'slotO':
      return 'O';
    case 'standard4':
      return 'F1';
    case 'standard8':
      return 'B1';
  }
}

export function shiftAccentHex(kind: ShiftVisualKind): string {
  switch (kind) {
    case 'standard4':
      return '#6EA8FF';
    case 'standard8':
      return '#3FD6A0';
    case 'slotS':
      return '#FFB454';
    case 'slotD':
      return '#A99BFF';
    case 'slotB':
      return '#FF9466';
    case 'slotO':
      return '#4CCFE6';
    case 'slotSStar':
      return '#FF7FB8';
    case 'slotBStar':
      return '#FF7D8E';
  }
}

/** slotLabel içindeki açık süre (örn. "B1 4s" → 4). */
export function parseExplicitDurationHours(
  slotLabel: string | null | undefined
): ShiftDuration | null {
  if (!slotLabel) return null;
  const match = slotLabel.match(/\b(4|8)\s*s\b/i);
  if (!match?.[1]) return null;
  return Number(match[1]) as ShiftDuration;
}

/**
 * PDF'de B1 4s olan ama eski normalize ile B1 8s yazılmış bilinen hücreler.
 * Yeniden yayınlanmamış ortamlarda kazanç/çizelgeyi düzeltir.
 */
const KNOWN_B1_4S_CELLS: ReadonlyArray<{ date: string; driver: string }> = [
  { date: '2026-08-02', driver: 'Murat MUZAFFER' },
  { date: '2026-08-02', driver: 'Alperen KARAKUS' },
  { date: '2026-08-02', driver: 'Yigit Firat ERKAYA' },
];

export function repairKnownPdfDurations(
  entries: ShiftScheduleEntry[]
): ShiftScheduleEntry[] {
  return entries.map((entry) => {
    const slot = entry.slotLabel?.trim().split(/\s+/)[0];
    if (slot !== 'B1' || entry.durationHours === 4) return entry;
    const hit = KNOWN_B1_4S_CELLS.some(
      (cell) =>
        cell.date === entry.shiftDate && namesMatch(entry.driverName, cell.driver)
    );
    if (!hit) return entry;
    return normalizeShiftTimes({
      ...entry,
      durationHours: 4,
      slotLabel: 'B1 4s',
    });
  });
}

/**
 * Slot / süre / saatleri hizala.
 * - B / B* her zaman 4s (eski yanlış 8s kayıtlarını düzelt)
 * - Diğerlerinde PDF'deki açık süreye saygı göster (örn. B1 4s)
 */
/**
 * Bu tarihten itibaren vardiya saatleri PDF'teki lejanttan gelir (Aralık 2026: B1 10:00–18:00).
 * Daha önceki aylar eskisi gibi varsayılan slot saatlerine çekilir.
 */
const STORED_TIMES_FROM = '2026-12-01';

function durationMinutes(start: string, end: string): number | null {
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? h! * 60 + m! : NaN;
  };
  const diff = toMin(end) - toMin(start);
  return Number.isFinite(diff) ? (diff + 24 * 60) % (24 * 60) : null;
}

export function normalizeShiftTimes<T extends {
  slotLabel?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  durationHours: ShiftDuration;
  shiftDate?: string | null;
}>(entry: T): T {
  const slotPart = entry.slotLabel?.trim().split(/\s+/)[0];
  if (!slotPart) return entry;

  const info = slotFromToken(slotPart);
  if (!info) return entry;

  const base = info.slot.replace('*', '');
  const explicit = parseExplicitDurationHours(entry.slotLabel);

  let hours: ShiftDuration;
  if (base === 'B') {
    hours = 4;
  } else if (explicit === 4 || explicit === 8) {
    hours = explicit;
  } else if (entry.durationHours === 4 || entry.durationHours === 8) {
    hours = entry.durationHours;
  } else {
    hours = info.hours;
  }

  // STORED_TIMES_FROM sonrasındaki vardiyalarda kayıttaki saat, süreyle tutarlıysa korunur.
  const useStored = Boolean(entry.shiftDate && entry.shiftDate >= STORED_TIMES_FROM);
  const storedStart = entry.startTime?.slice(0, 5) ?? null;
  const storedEnd = entry.endTime?.slice(0, 5) ?? null;
  const times =
    useStored && storedStart && storedEnd && durationMinutes(storedStart, storedEnd) === hours * 60
      ? { start: storedStart, end: storedEnd }
      : resolveShiftTimes(slotPart, hours);
  const nextLabel = buildSlotLabel(info.slot, hours);

  if (
    entry.durationHours === hours &&
    entry.startTime === times.start &&
    entry.endTime === times.end &&
    entry.slotLabel === nextLabel
  ) {
    return entry;
  }

  return {
    ...entry,
    durationHours: hours,
    startTime: times.start,
    endTime: times.end,
    slotLabel: nextLabel,
  };
}
