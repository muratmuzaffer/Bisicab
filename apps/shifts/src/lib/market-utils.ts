import type { BoardDurationChoice, ShiftMarketListing, ShiftMarketOffer } from './market-types';
import type { ShiftDuration, ShiftScheduleEntry } from './types';
import { DAY_NAMES_TR, MONTH_NAMES_TR, namesMatch } from './utils';

export const POSTIT_TONES = ['yellow', 'pink', 'blue', 'green', 'orange'] as const;
export type PostitTone = (typeof POSTIT_TONES)[number];

/** Form placeholder — gerçek hesap numarası değil. */
export const IBAN_PLACEHOLDER = 'TR00 0000 0000 0000 0000 0000 00';

/** İlanlar vardiya başlangıcından bu kadar saat önce kapanır (sabit kural). */
export const MARKET_CLOSE_BEFORE_SHIFT_HOURS = 8;

/** Taban / teklif tavan fiyatı (₺). */
export const MARKET_MAX_PRICE_4H = 1400;
export const MARKET_MAX_PRICE_8H = 2800;

/** Her yeni teklif bir öncekinden en az bu kadar yüksek olmalı (₺). */
export const MARKET_OFFER_STEP = 50;

export function marketMaxPrice(durationHours: ShiftDuration | number | null | undefined): number {
  return durationHours === 4 ? MARKET_MAX_PRICE_4H : MARKET_MAX_PRICE_8H;
}

/** Bir sonraki teklifin alt sınırı (taban veya en yüksek teklif + adım). */
export function nextOfferMin(listing: {
  minPrice: number;
  offers: Array<{ amount: number }>;
}): number {
  if (listing.offers.length === 0) return listing.minPrice;
  const bestAmount = Math.max(...listing.offers.map((offer) => offer.amount));
  return bestAmount + MARKET_OFFER_STEP;
}

/** İlan panoda kalma süresi seçenekleri. */
export const BOARD_DURATION_OPTIONS: Array<{ value: BoardDurationChoice; label: string }> = [
  { value: 1, label: '1 saat' },
  { value: 3, label: '3 saat' },
  { value: 6, label: '6 saat' },
  { value: 12, label: '12 saat' },
  { value: 24, label: '24 saat' },
  { value: 48, label: '48 saat' },
  {
    value: 'shift',
    label: `Vardiyadan ${MARKET_CLOSE_BEFORE_SHIFT_HOURS} saat öncesine kadar`,
  },
];

/** Satıcıya göre sabit renk (aynı isim → aynı renk). */
export const SELLER_COLOR_PALETTE = [
  { key: 'sky', bar: '#0ea5e9', soft: '#e0f2fe', text: '#0c4a6e' },
  { key: 'violet', bar: '#8b5cf6', soft: '#ede9fe', text: '#4c1d95' },
  { key: 'rose', bar: '#f43f5e', soft: '#ffe4e6', text: '#881337' },
  { key: 'emerald', bar: '#10b981', soft: '#d1fae5', text: '#064e3b' },
  { key: 'amber', bar: '#f59e0b', soft: '#fef3c7', text: '#78350f' },
  { key: 'indigo', bar: '#6366f1', soft: '#e0e7ff', text: '#312e81' },
  { key: 'teal', bar: '#14b8a6', soft: '#ccfbf1', text: '#134e4a' },
  { key: 'orange', bar: '#f97316', soft: '#ffedd5', text: '#7c2d12' },
  { key: 'fuchsia', bar: '#d946ef', soft: '#fae8ff', text: '#701a75' },
  { key: 'lime', bar: '#84cc16', soft: '#ecfccb', text: '#365314' },
] as const;

export type SellerColorTone = (typeof SELLER_COLOR_PALETTE)[number];

export function sellerColorFor(name: string): SellerColorTone {
  const normalized = name.trim().toLocaleLowerCase('tr');
  let sum = 0;
  for (let i = 0; i < normalized.length; i++) {
    sum += normalized.charCodeAt(i) * (i + 3);
  }
  return SELLER_COLOR_PALETTE[sum % SELLER_COLOR_PALETTE.length]!;
}

export function normalizeIban(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, '').toUpperCase();
}

export function formatIbanDisplay(iban: string): string {
  return normalizeIban(iban).replace(/(.{4})/g, '$1 ').trim();
}

/** İlandaki satıcı IBAN’ı; yoksa boş. */
export function resolveListingIban(listing: { iban?: string | null }): string {
  return normalizeIban(listing.iban);
}

/** Post-it renkleri ve eğimleri ilan id'sinden türetilir; sunucu ve tarayıcı aynı sonucu üretir. */
export function postitToneFor(id: string): PostitTone {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return POSTIT_TONES[sum % POSTIT_TONES.length]!;
}

const TILT_STEPS = [-3.2, 2.1, -1.6, 3.4, -2.6, 1.3, 3.8, -0.9] as const;

export function postitTiltFor(id: string): number {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i) * (i + 1);
  return TILT_STEPS[sum % TILT_STEPS.length]!;
}

/** Post-it üzerinde satır kaydırmayı azaltan kısa tarih: "17 Ağustos · Pzt". */
export function formatDateCompactTr(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  return `${date.getDate()} ${MONTH_NAMES_TR[date.getMonth()]} · ${DAY_NAMES_TR[date.getDay()]}`;
}

/** Kartta belirgin tarih parçaları. */
export function formatDatePartsTr(isoDate: string): {
  day: number;
  month: string;
  weekday: string;
} {
  const date = new Date(`${isoDate}T12:00:00`);
  return {
    day: date.getDate(),
    month: MONTH_NAMES_TR[date.getMonth()]!,
    weekday: DAY_NAMES_TR[date.getDay()]!,
  };
}

export function formatPrice(amount: number): string {
  return `${new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)} ₺`;
}

export function shiftLabel(listing: {
  slotLabel: string | null;
  startTime: string | null;
  endTime: string | null;
  durationHours: ShiftDuration;
}): string {
  const slot = listing.slotLabel?.trim() || `${listing.durationHours}s`;
  const times =
    listing.startTime && listing.endTime
      ? `${listing.startTime.slice(0, 5)}–${listing.endTime.slice(0, 5)}`
      : '';
  return times ? `${slot} · ${times}` : slot;
}

export function shiftsForDriver(
  entries: ShiftScheduleEntry[],
  driverName: string
): ShiftScheduleEntry[] {
  if (!driverName.trim()) return [];
  return entries
    .filter((e) => namesMatch(e.driverName, driverName))
    .sort((a, b) => a.shiftDate.localeCompare(b.shiftDate));
}

export function highestOffer(offers: ShiftMarketOffer[]): ShiftMarketOffer | null {
  if (offers.length === 0) return null;
  return offers.reduce((best, offer) => (offer.amount > best.amount ? offer : best));
}

/** En son teklif veren (kronolojik) — otomatik satışta kazanan. */
export function lastOffer(offers: ShiftMarketOffer[]): ShiftMarketOffer | null {
  if (offers.length === 0) return null;
  return [...offers].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
}

export function sortOffersByAmount(offers: ShiftMarketOffer[]): ShiftMarketOffer[] {
  return [...offers].sort(
    (a, b) => b.amount - a.amount || a.createdAt.localeCompare(b.createdAt)
  );
}

/** Avrupa/İstanbul takvim günü YYYY-MM-DD. */
export function todayIsoTurkey(now = new Date()): string {
  return now.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
}

type ListingSchedule = {
  shiftDate: string;
  startTime?: string | null;
  expiresAt?: string | null;
};

/** Vardiyanın başlama anı (TR). */
export function shiftStartsAt(listing: Pick<ListingSchedule, 'shiftDate' | 'startTime'>): Date {
  const time = (listing.startTime?.trim() || '00:00').slice(0, 5);
  const normalized = /^\d{2}:\d{2}$/.test(time) ? time : '00:00';
  return new Date(`${listing.shiftDate}T${normalized}:00+03:00`);
}

/** En geç kapanış: vardiya başlangıcından MARKET_CLOSE_BEFORE_SHIFT_HOURS saat önce. */
export function marketHardCloseAt(
  listing: Pick<ListingSchedule, 'shiftDate' | 'startTime'>
): Date {
  const shiftStart = shiftStartsAt(listing);
  return new Date(
    shiftStart.getTime() - MARKET_CLOSE_BEFORE_SHIFT_HOURS * 60 * 60 * 1000
  );
}

/**
 * İlanın panoda kapanış anı.
 * Satıcının seçtiği expiresAt kullanılır; yoksa hard close.
 * Vardiyadan 8 saat öncesini asla aşmaz.
 */
export function listingEndsAt(listing: ListingSchedule): Date {
  const hardClose = marketHardCloseAt(listing);
  if (listing.expiresAt) {
    const exp = new Date(listing.expiresAt);
    if (!Number.isNaN(exp.getTime())) {
      return exp.getTime() <= hardClose.getTime() ? exp : hardClose;
    }
  }
  return hardClose;
}

/** Panoda kalma seçiminden expires_at üretir (vardiyadan 8 saat öncesini aşmaz). */
export function resolveExpiresAt(input: {
  shiftDate: string;
  startTime?: string | null;
  boardHours?: BoardDurationChoice | null;
  expiresAt?: string | null;
  now?: Date;
}): string {
  const hardClose = marketHardCloseAt(input);
  const now = input.now ?? new Date();

  if (input.expiresAt) {
    const given = new Date(input.expiresAt);
    if (!Number.isNaN(given.getTime())) {
      const capped = given.getTime() <= hardClose.getTime() ? given : hardClose;
      return capped.toISOString();
    }
  }

  if (input.boardHours === 'shift' || input.boardHours == null) {
    return hardClose.toISOString();
  }

  const hours = Number(input.boardHours);
  if (!Number.isFinite(hours) || hours <= 0) {
    return hardClose.toISOString();
  }

  const candidate = new Date(now.getTime() + hours * 60 * 60 * 1000);
  return (candidate.getTime() <= hardClose.getTime() ? candidate : hardClose).toISOString();
}

/** İlan kapanış zamanı geldiyse true. */
export function isListingExpired(listing: ListingSchedule, now = new Date()): boolean {
  return now.getTime() >= listingEndsAt(listing).getTime();
}

/** Post-it / detayda gösterilen kapanış metni. */
export function formatListingDeadline(listing: ListingSchedule): string {
  const end = listingEndsAt(listing);
  return end.toLocaleString('tr-TR', {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function marketSalesForMonth(
  listings: ShiftMarketListing[],
  year: number,
  month: number
): ShiftMarketListing[] {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return listings.filter(
    (listing) => listing.status === 'sold' && listing.shiftDate.startsWith(prefix) && listing.soldToName
  );
}

/** Satılan pazar ilanlarını çizelgeye uygular: vardiya alıcıya geçer. */
export function applyMarketSalesToEntries(
  entries: ShiftScheduleEntry[],
  listings: ShiftMarketListing[]
): ShiftScheduleEntry[] {
  const sold = [...listings]
    .filter((listing) => listing.status === 'sold' && listing.soldToName)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const result = entries.map((entry) => ({ ...entry }));

  for (const listing of sold) {
    const candidates = result
      .map((entry, index) => ({ entry, index }))
      .filter(
        ({ entry }) =>
          namesMatch(entry.driverName, listing.sellerName) && entry.shiftDate === listing.shiftDate
      );

    if (candidates.length === 0) continue;

    // Yanlış vardiyayı (satıştan sonra alınan yeni mesaiyi) götürmemek için
    // süre / slot eşleşmesi zorunlu; yoksa bu satışı atla.
    let pick =
      candidates.find(({ entry }) => entry.durationHours === listing.durationHours) ??
      (listing.slotLabel
        ? candidates.find(({ entry }) => entry.slotLabel === listing.slotLabel)
        : undefined);

    if (!pick && candidates.length === 1 && candidates[0]!.entry.durationHours === listing.durationHours) {
      pick = candidates[0];
    }
    if (!pick) continue;

    result[pick.index] = {
      ...result[pick.index]!,
      driverName: listing.soldToName!,
    };
  }

  return result;
}

export function parsePriceInput(value: string): number | null {
  const normalized = value.replace(/\s/g, '').replace(',', '.');
  if (!normalized) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed * 100) / 100;
}

/** Teklif kurallarını doğrular; hata varsa Türkçe mesaj döner. */
export function validateOffer(
  listing: ShiftMarketListing,
  bidderName: string,
  amount: number
): string | null {
  if (!bidderName.trim()) return 'Teklif için adınızı seçin';
  if (listing.status !== 'open') return 'Bu ilan artık teklife açık değil';
  if (isListingExpired(listing)) {
    return 'İlan süresi doldu — teklif alınamaz';
  }
  if (namesMatch(listing.sellerName, bidderName)) {
    return 'Kendi ilanınıza teklif veremezsiniz';
  }
  if (!Number.isFinite(amount) || amount <= 0) return 'Geçerli bir tutar girin';
  if (amount < listing.minPrice) {
    return `Teklif taban fiyatın altında olamaz: en az ${formatPrice(listing.minPrice)}`;
  }
  const maxPrice = marketMaxPrice(listing.durationHours);
  if (amount > maxPrice) {
    return `Teklif tavanın üzerinde olamaz: en fazla ${formatPrice(maxPrice)} (${listing.durationHours === 4 ? '4' : '8'} saat)`;
  }
  if (listing.offers.some((offer) => offer.amount === amount)) {
    return `Bu tutarda teklif var — en az ${formatPrice(MARKET_OFFER_STEP)} artırın`;
  }
  const minNext = nextOfferMin(listing);
  if (amount < minNext) {
    return `Yeni teklif en az ${formatPrice(minNext)} olmalı (+${MARKET_OFFER_STEP} ₺)`;
  }
  return null;
}

export function validateListingInput(input: {
  sellerName: string;
  shiftDate: string;
  minPrice: number | null;
  durationHours?: ShiftDuration | number | null;
  startTime?: string | null;
  iban?: string | null;
  expiresAt?: string | null;
}): string | null {
  if (!input.sellerName.trim()) return 'İlan için adınızı seçin';
  if (!input.shiftDate) return 'Vardiya tarihi seçin';
  if (isListingExpired({ shiftDate: input.shiftDate, startTime: input.startTime })) {
    return `Vardiyaya ${MARKET_CLOSE_BEFORE_SHIFT_HOURS} saatten az kaldı — ilan açılamaz`;
  }
  if (input.minPrice === null || !Number.isFinite(input.minPrice)) {
    return 'Taban fiyat girin';
  }
  if (input.minPrice <= 0) return 'Taban fiyat sıfırdan büyük olmalı';
  const maxPrice = marketMaxPrice(input.durationHours);
  if (input.minPrice > maxPrice) {
    return `Taban fiyat en fazla ${formatPrice(maxPrice)} olabilir (${input.durationHours === 4 ? '4' : '8'} saat)`;
  }
  const iban = normalizeIban(input.iban);
  if (!iban) return 'IBAN girin';
  if (!/^TR\d{24}$/.test(iban)) {
    return 'Geçerli bir TR IBAN girin (TR + 24 rakam)';
  }
  if (input.expiresAt) {
    const exp = new Date(input.expiresAt);
    if (Number.isNaN(exp.getTime())) return 'Geçersiz ilan süresi';
    if (exp.getTime() <= Date.now()) return 'İlan süresi gelecekte olmalı';
  }
  return null;
}
