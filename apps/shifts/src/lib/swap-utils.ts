import type { ShiftMarketListing } from './market-types';
import type {
  CreateShiftSwapInput,
  ShiftScheduleEntry,
  ShiftSwap,
  SwapShiftItem,
} from './types';
import { namesMatch } from './utils';

export function isMarketSwap(swap: Pick<ShiftSwap, 'source' | 'marketListingId' | 'note'>): boolean {
  return (
    swap.source === 'market' ||
    Boolean(swap.marketListingId) ||
    Boolean(swap.note && /^Pazar\b/i.test(swap.note))
  );
}

export function marketSaleNote(price: number | null | undefined, listingId: string): string {
  const pricePart =
    price != null && Number.isFinite(price)
      ? `${new Intl.NumberFormat('tr-TR', {
          maximumFractionDigits: 2,
        }).format(price)} ₺`
      : 'satış';
  return `Pazar · ${pricePart} · #${listingId}`;
}

export function parseMarketListingIdFromNote(note: string | null | undefined): string | null {
  if (!note) return null;
  const withoutVacate = stripVacatedMarkerFromNote(note) ?? '';
  const match = withoutVacate.match(/#([0-9a-f-]{36})\s*$/i);
  return match?.[1] ?? null;
}

/** Not içindeki boşaltma işaretçisi: `∅vacate:[...]` veya `· ∅vacate:[...]` */
const VACATE_NOTE_RE = /(?:\s*·\s*)?∅?vacate:(\[[\s\S]*?\])\s*$/i;

export function stripVacatedMarkerFromNote(note: string | null | undefined): string | null {
  if (!note) return null;
  const cleaned = note.replace(VACATE_NOTE_RE, '').trim();
  // Eski / bozuk kayıtlar için: notun herhangi bir yerinde ham vacate JSON varsa temizle
  const cleaned2 = cleaned.replace(/(?:\s*·\s*)?∅?vacate:\[[\s\S]*?\]/gi, '').trim();
  return cleaned2 || null;
}

export function parseVacatedShiftsFromNote(note: string | null | undefined): SwapShiftItem[] {
  if (!note) return [];
  const match = note.match(VACATE_NOTE_RE) ?? note.match(/∅?vacate:(\[[\s\S]*?\])/i);
  if (!match?.[1]) return [];
  try {
    return parseSwapShiftsJson(JSON.parse(match[1]));
  } catch {
    return [];
  }
}

export function attachVacatedShiftsToNote(
  note: string | null | undefined,
  vacated: SwapShiftItem[]
): string | null {
  const base = stripVacatedMarkerFromNote(note);
  if (vacated.length === 0) return base;
  const payload = JSON.stringify(
    vacated.map((item) => ({ date: item.date, slot: item.slot, hours: item.hours }))
  );
  return `${base ? `${base} · ` : ''}∅vacate:${payload}`;
}

export function resolveVacatedShifts(
  swap: Pick<ShiftSwap, 'vacatedShifts' | 'note'>
): SwapShiftItem[] {
  if (swap.vacatedShifts?.length) return swap.vacatedShifts;
  return parseVacatedShiftsFromNote(swap.note);
}

export function marketListingIdOfSwap(
  swap: Pick<ShiftSwap, 'marketListingId' | 'note'>
): string | null {
  return swap.marketListingId?.trim() || parseMarketListingIdFromNote(swap.note);
}

/**
 * Pazar satışlarının mükerrer değişim kayıtlarını tekilleştirir (en eski kalır).
 * Normal değişimler aynen korunur.
 */
export function dedupeSwaps(swaps: ShiftSwap[]): ShiftSwap[] {
  const seenMarket = new Set<string>();
  const result: ShiftSwap[] = [];

  // En eski pazar kaydını tutmak için eskiden yeniye bak
  const chronological = [...swaps].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const keepIds = new Set<string>();

  for (const swap of chronological) {
    if (!isMarketSwap(swap)) {
      keepIds.add(swap.id);
      continue;
    }
    const listingId = marketListingIdOfSwap(swap);
    if (!listingId) {
      keepIds.add(swap.id);
      continue;
    }
    if (seenMarket.has(listingId)) continue;
    seenMarket.add(listingId);
    keepIds.add(swap.id);
  }

  for (const swap of swaps) {
    if (keepIds.has(swap.id)) result.push(swap);
  }
  return result;
}

/** Pazar satışını değişim geçmişine yazmak için girdi (alıcı ← satıcı). */
export function marketListingToSwapInput(listing: ShiftMarketListing): CreateShiftSwapInput | null {
  if (listing.status !== 'sold' || !listing.soldToName?.trim()) return null;
  const hours = listing.durationHours === 4 ? 4 : 8;
  const slot =
    listing.slotLabel?.trim() ||
    [listing.startTime?.slice(0, 5), listing.endTime?.slice(0, 5)].filter(Boolean).join('–') ||
    `${hours}s`;

  return {
    requesterName: listing.soldToName.trim(),
    partnerName: listing.sellerName.trim(),
    requesterShifts: [],
    partnerShifts: [{ date: listing.shiftDate, slot, hours }],
    oneWay: true,
    source: 'market',
    marketListingId: listing.id,
    soldPrice: listing.soldPrice,
    note: marketSaleNote(listing.soldPrice, listing.id),
  };
}

export function shiftsForDriver(
  entries: ShiftScheduleEntry[],
  driverName: string
): ShiftScheduleEntry[] {
  return entries
    .filter((e) => namesMatch(e.driverName, driverName))
    .sort((a, b) => a.shiftDate.localeCompare(b.shiftDate));
}

export function shiftDatesForDriver(
  entries: ShiftScheduleEntry[],
  driverName: string
): Set<string> {
  return new Set(shiftsForDriver(entries, driverName).map((e) => e.shiftDate));
}

/** Partner vardiyası, benim o gün vardiyam yoksa çakışmaz. */
export function filterPartnerShiftsNonConflicting(
  partnerShifts: ShiftScheduleEntry[],
  requesterDates: Set<string>,
  enabled: boolean
): ShiftScheduleEntry[] {
  if (!enabled) return partnerShifts;
  return partnerShifts.filter((s) => !requesterDates.has(s.shiftDate));
}

/** Partner o gün başka vardiyada; seçili alınan vardiya o günse aynı gün takas mümkün. */
export function canGiveShiftOnDate(
  date: string,
  partnerDates: Set<string>,
  selectedPartnerShifts: ShiftScheduleEntry[]
): { ok: boolean; reason?: 'free' | 'same_day_swap' | 'partner_busy' } {
  if (!partnerDates.has(date)) return { ok: true, reason: 'free' };
  if (selectedPartnerShifts.some((s) => s.shiftDate === date)) {
    return { ok: true, reason: 'same_day_swap' };
  }
  return { ok: false, reason: 'partner_busy' };
}

export function validateGiveShifts(
  giveShifts: ShiftScheduleEntry[],
  takeShifts: ShiftScheduleEntry[],
  partnerDates: Set<string>
): string | null {
  for (const g of giveShifts) {
    const check = canGiveShiftOnDate(g.shiftDate, partnerDates, takeShifts);
    if (!check.ok) {
      return `Partnerin ${g.shiftDate.split('-').reverse().join('.')} tarihinde zaten vardiyası var. O gün için partnerin vardiyasını da “alınan” listesine ekleyin (aynı gün takas) veya başka bir gün seçin.`;
    }
  }
  return null;
}

/** @deprecated Tüm vardiyalar gösteriliyor; canGiveShiftOnDate kullanın */
export function filterRequesterShiftsGiveable(
  requesterShifts: ShiftScheduleEntry[],
  partnerDates: Set<string>
): ShiftScheduleEntry[] {
  return requesterShifts.filter((s) => !partnerDates.has(s.shiftDate));
}

export function shiftSummary(entry: ShiftScheduleEntry): string {
  const slot = entry.slotLabel ?? `${entry.durationHours}s`;
  const times =
    entry.startTime && entry.endTime
      ? `${entry.startTime.slice(0, 5)}–${entry.endTime.slice(0, 5)}`
      : '';
  return times ? `${slot} · ${times}` : slot;
}

export function entryToSwapItem(entry: ShiftScheduleEntry): SwapShiftItem {
  return {
    date: entry.shiftDate,
    slot: shiftSummary(entry),
    hours: entry.durationHours,
  };
}

export function totalSwapHours(items: SwapShiftItem[]): number {
  return items.reduce((sum, item) => sum + item.hours, 0);
}

export function formatHoursTotal(hours: number): string {
  return `${hours}s`;
}

export type SwapTransferMode = 'swap' | 'take' | 'give';

export function normalizeCreateSwapInput(input: CreateShiftSwapInput): {
  requesterShifts: SwapShiftItem[];
  partnerShifts: SwapShiftItem[];
  vacatedShifts: SwapShiftItem[];
  oneWay: boolean;
  transferMode: SwapTransferMode;
} {
  const partnerShiftsRaw =
    input.partnerShifts ??
    (input.partnerDate
      ? [{ date: input.partnerDate, slot: input.partnerSlot ?? '', hours: 4 as const }]
      : []);

  const requesterShiftsRaw =
    input.requesterShifts ??
    (input.requesterDate
      ? [{ date: input.requesterDate, slot: input.requesterSlot ?? '', hours: 8 as const }]
      : []);

  const transferMode: SwapTransferMode =
    input.transferMode === 'take' || input.transferMode === 'give'
      ? input.transferMode
      : input.oneWay
        ? 'take'
        : 'swap';

  const requesterShifts = transferMode === 'take' ? [] : requesterShiftsRaw;
  const partnerShifts = transferMode === 'give' ? [] : partnerShiftsRaw;
  const vacatedShifts =
    transferMode === 'take' ? parseSwapShiftsJson(input.vacatedShifts ?? []) : [];

  return {
    requesterShifts,
    partnerShifts,
    vacatedShifts,
    oneWay: transferMode !== 'swap',
    transferMode,
  };
}

export function parseSwapShiftsJson(value: unknown): SwapShiftItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is SwapShiftItem => {
      if (!item || typeof item !== 'object') return false;
      const row = item as SwapShiftItem;
      return Boolean(row.date && row.slot && (row.hours === 4 || row.hours === 8));
    })
    .map((item) => ({
      date: item.date,
      slot: item.slot,
      hours: item.hours,
    }));
}

function findEntryIndexForSwapItem(
  entries: ShiftScheduleEntry[],
  driverName: string,
  item: SwapShiftItem
): number {
  const candidates = entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => namesMatch(entry.driverName, driverName) && entry.shiftDate === item.date);

  if (candidates.length === 0) return -1;
  if (candidates.length === 1) return candidates[0]!.index;

  const byHours = candidates.find(({ entry }) => entry.durationHours === item.hours);
  if (byHours) return byHours.index;

  const slotToken = item.slot.split(/[\s·]/)[0]?.trim();
  if (slotToken) {
    const bySlot = candidates.find(({ entry }) => entry.slotLabel === slotToken);
    if (bySlot) return bySlot.index;
  }

  return candidates[0]!.index;
}

/**
 * Hesap adı (Yıldırım) ile PDF adı (YILDIRIM) farklı yazılsa bile
 * çizelgedeki mevcut yazımı koru — kazanç listesinde çift satır olmasın.
 */
function resolveScheduleDriverName(
  scheduleEntries: ShiftScheduleEntry[],
  name: string
): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  const hit = scheduleEntries.find((entry) => namesMatch(entry.driverName, trimmed));
  return hit?.driverName ?? trimmed;
}

/** Kayıtlı değişimleri çizelgeye uygular (orijinal PDF verisi değişmez). */
export function applySwapsToEntries(
  entries: ShiftScheduleEntry[],
  swaps: ShiftSwap[]
): ShiftScheduleEntry[] {
  const ordered = [...swaps].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const original = entries.map((entry) => ({ ...entry }));
  let result = original.map((entry) => ({ ...entry }));

  for (const swap of ordered) {
    // Pazar satışları da burada uygulanır (zaman sırası: sat → sonra aynı güne tekrar al çalışsın).
    // applyMarketSalesToEntries ile ikinci kez uygulanmaz.
    const partnerCanonical = resolveScheduleDriverName(original, swap.partnerName);
    const requesterCanonical = resolveScheduleDriverName(original, swap.requesterName);

    for (const item of swap.requesterShifts) {
      const index = findEntryIndexForSwapItem(result, swap.requesterName, item);
      if (index >= 0) {
        result[index] = { ...result[index]!, driverName: partnerCanonical };
      }
    }

    const keptTakenIds = new Set<string>();
    for (const item of swap.partnerShifts) {
      let index = findEntryIndexForSwapItem(result, swap.partnerName, item);
      if (index >= 0) {
        result[index] = { ...result[index]!, driverName: requesterCanonical };
        keptTakenIds.add(result[index]!.id);
        continue;
      }
      // Daha önce aktarılmış olabilir — requester üzerindeki eşleşeni koru
      index = findEntryIndexForSwapItem(result, swap.requesterName, item);
      if (index >= 0) keptTakenIds.add(result[index]!.id);
    }

    const removeIds = new Set<string>();
    for (const item of resolveVacatedShifts(swap)) {
      const index = findEntryIndexForSwapItem(result, swap.requesterName, item);
      if (index >= 0) removeIds.add(result[index]!.id);
    }

    // Alınan günlerde requester’ın eski vardiyası kalmasın (ör. 4s + yeni 8s → sadece 8s).
    // Pazar alımında da geçerli: aynı gün iki vardiya olmasın.
    if (swap.partnerShifts.length > 0 && keptTakenIds.size > 0) {
      const takeDates = new Set(swap.partnerShifts.map((item) => item.date));
      for (const entry of result) {
        if (!takeDates.has(entry.shiftDate)) continue;
        if (!namesMatch(entry.driverName, swap.requesterName)) continue;
        if (keptTakenIds.has(entry.id)) continue;
        removeIds.add(entry.id);
      }
    }

    if (removeIds.size > 0) {
      result = result.filter((entry) => !removeIds.has(entry.id));
    }
  }

  return result;
}

export function swapsForMonth(swaps: ShiftSwap[], year: number, month: number): ShiftSwap[] {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return swaps.filter((swap) =>
    [...swap.requesterShifts, ...swap.partnerShifts, ...resolveVacatedShifts(swap)].some((item) =>
      item.date.startsWith(prefix)
    )
  );
}
