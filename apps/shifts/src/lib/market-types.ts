import type { ShiftDuration } from './types';

export type MarketListingStatus = 'open' | 'sold' | 'cancelled';

export interface ShiftMarketOffer {
  id: string;
  listingId: string;
  bidderName: string;
  amount: number;
  note: string | null;
  createdAt: string;
}

export interface ShiftMarketListing {
  id: string;
  sellerName: string;
  shiftDate: string;
  slotLabel: string | null;
  startTime: string | null;
  endTime: string | null;
  durationHours: ShiftDuration;
  /** Taban fiyat — teklifler bunun altında olamaz. */
  minPrice: number;
  /** Satıcının IBAN’ı (ödeme için). */
  iban: string | null;
  note: string | null;
  /** Panoda açık kalma bitiş anı (ISO). Yoksa vardiya başlangıcı. */
  expiresAt: string | null;
  status: MarketListingStatus;
  soldToName: string | null;
  soldPrice: number | null;
  createdAt: string;
  offers: ShiftMarketOffer[];
}

/** Panoda kalma süresi: saat sayısı veya vardiya başlangıcına kadar. */
export type BoardDurationChoice = number | 'shift';

export interface CreateListingInput {
  sellerName: string;
  shiftDate: string;
  slotLabel?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  durationHours?: ShiftDuration;
  minPrice: number;
  iban?: string | null;
  note?: string | null;
  /** Saat (1–168) veya 'shift'. */
  boardHours?: BoardDurationChoice | null;
  expiresAt?: string | null;
}

/** Satıcının açık ilanı güncellemesi. */
export interface UpdateListingInput {
  actorName: string;
  shiftDate?: string;
  slotLabel?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  durationHours?: ShiftDuration;
  minPrice?: number;
  iban?: string | null;
  note?: string | null;
  boardHours?: BoardDurationChoice | null;
  expiresAt?: string | null;
}

export interface CreateOfferInput {
  bidderName: string;
  amount: number;
  note?: string | null;
}

/** Admin paneli: teklif + ilan özeti. */
export interface AdminMarketOfferRow {
  offerId: string;
  listingId: string;
  bidderName: string;
  amount: number;
  note: string | null;
  createdAt: string;
  sellerName: string;
  shiftDate: string;
  durationHours: ShiftDuration;
  slotLabel: string | null;
  startTime: string | null;
  endTime: string | null;
  listingStatus: MarketListingStatus;
  minPrice: number;
}
