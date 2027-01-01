import { createClient } from '@supabase/supabase-js';
import { createSupabaseServer } from './supabase-server';
import {
  createLocalSwap,
  deleteLocalSwap,
  findLocalSwapById,
  findLocalSwapByMarketListingId,
  listLocalPendingCancelRequests,
  listLocalSwaps,
  rejectLocalSwapCancel,
  requestLocalSwapCancel,
} from './local-swap-store';
import type { ShiftMarketListing } from './market-types';
import {
  attachVacatedShiftsToNote,
  dedupeSwaps,
  isMarketSwap,
  marketListingIdOfSwap,
  marketListingToSwapInput,
  normalizeCreateSwapInput,
  parseMarketListingIdFromNote,
  parseSwapShiftsJson,
  parseVacatedShiftsFromNote,
} from './swap-utils';
import type { CreateShiftSwapInput, ShiftSwap, ShiftSwapSource, SwapShiftItem } from './types';

function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

function legacyFromShifts(
  requesterShifts: SwapShiftItem[],
  partnerShifts: SwapShiftItem[]
): Pick<ShiftSwap, 'requesterDate' | 'partnerDate' | 'requesterSlot' | 'partnerSlot'> {
  const firstGive = requesterShifts[0];
  const firstTake = partnerShifts[0];
  return {
    requesterDate: firstGive?.date ?? null,
    partnerDate: firstTake?.date ?? firstGive?.date ?? '',
    requesterSlot: firstGive?.slot ?? null,
    partnerSlot: firstTake?.slot ?? firstGive?.slot ?? null,
  };
}

function mapRow(row: Record<string, unknown>): ShiftSwap {
  const parsedRequester = parseSwapShiftsJson(row.requester_shifts);
  const parsedPartner = parseSwapShiftsJson(row.partner_shifts);

  // jsonb tarafı doluysa boş tarafı legacy kolonla doldurma.
  // Aksi halde karşılıksız vermede partner_date (= verilen gün) sahte “alınan”
  // vardiya üretir ve apply çizelgeyi geri alır.
  const hasJsonPayload = parsedRequester.length > 0 || parsedPartner.length > 0;

  const requesterShifts = hasJsonPayload
    ? parsedRequester
    : row.requester_date
      ? [
          {
            date: row.requester_date as string,
            slot: (row.requester_slot as string | null) ?? '',
            hours: 8 as const,
          },
        ]
      : [];

  const partnerShifts = hasJsonPayload
    ? parsedPartner
    : row.partner_date
      ? [
          {
            date: row.partner_date as string,
            slot: (row.partner_slot as string | null) ?? '',
            hours: 4 as const,
          },
        ]
      : [];

  const legacy = legacyFromShifts(requesterShifts, partnerShifts);

  const note = (row.note as string | null) ?? null;
  const vacatedFromCol = parseSwapShiftsJson(row.vacated_shifts);
  const vacatedShifts =
    vacatedFromCol.length > 0 ? vacatedFromCol : parseVacatedShiftsFromNote(note);
  const marketListingId =
    (row.market_listing_id as string | null | undefined) ??
    parseMarketListingIdFromNote(note);
  const rawSource = row.source as string | null | undefined;
  const source: ShiftSwapSource =
    rawSource === 'market' || Boolean(marketListingId) || Boolean(note && /^Pazar\b/i.test(note))
      ? 'market'
      : 'swap';
  const soldPriceRaw = row.sold_price;
  let soldPrice =
    soldPriceRaw === null || soldPriceRaw === undefined ? null : Number(soldPriceRaw);
  if (soldPrice == null || !Number.isFinite(soldPrice)) {
    const fromNote = note?.match(/Pazar\s·\s([\d.]+)\s*₺/);
    if (fromNote?.[1]) {
      const parsed = Number(fromNote[1].replace(/\./g, ''));
      soldPrice = Number.isFinite(parsed) ? parsed : null;
    } else {
      soldPrice = null;
    }
  }

  return {
    id: row.id as string,
    requesterName: row.requester_name as string,
    partnerName: row.partner_name as string,
    requesterDate: legacy.requesterDate ?? (row.requester_date as string | null) ?? null,
    partnerDate: legacy.partnerDate || ((row.partner_date as string | null) ?? ''),
    requesterSlot: legacy.requesterSlot ?? (row.requester_slot as string | null) ?? null,
    partnerSlot: legacy.partnerSlot ?? (row.partner_slot as string | null) ?? null,
    requesterShifts,
    partnerShifts,
    vacatedShifts,
    note,
    createdAt: row.created_at as string,
    cancelRequestedAt: (row.cancel_requested_at as string | null) ?? null,
    cancelRequestedBy: (row.cancel_requested_by as string | null) ?? null,
    source,
    marketListingId: marketListingId ?? null,
    soldPrice: Number.isFinite(soldPrice) ? soldPrice : null,
  };
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  return error?.code === 'PGRST204' || /could not find the .* column/i.test(error?.message ?? '');
}

async function fetchSwapsRaw(limit = 500): Promise<ShiftSwap[]> {
  if (!isSupabaseConfigured()) {
    return listLocalSwaps(limit);
  }

  try {
    const supabase = createSupabaseServer();
    const { data, error } = await supabase
      .from('shift_swaps')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    if (data && data.length > 0) return data.map(mapRow);
  } catch {
    /* fallback */
  }

  return listLocalSwaps(limit);
}

/** Pazar ilanı başına tek kayıt bırak; fazlaları sil. */
export async function cleanupDuplicateMarketSwaps(): Promise<number> {
  const swaps = await fetchSwapsRaw(2000);
  const byListing = new Map<string, ShiftSwap[]>();

  for (const swap of swaps) {
    if (!isMarketSwap(swap)) continue;
    const listingId = marketListingIdOfSwap(swap);
    if (!listingId) continue;
    const group = byListing.get(listingId) ?? [];
    group.push(swap);
    byListing.set(listingId, group);
  }

  let deleted = 0;
  for (const group of byListing.values()) {
    if (group.length <= 1) continue;
    group.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const [keep, ...dupes] = group;
    // En eskide market_listing_id boşsa note'tan geri yaz
    if (keep && !keep.marketListingId) {
      const listingId = marketListingIdOfSwap(keep);
      if (listingId && isSupabaseConfigured()) {
        try {
          const supabase = getServiceClient();
          await supabase
            .from('shift_swaps')
            .update({ market_listing_id: listingId, source: 'market' })
            .eq('id', keep.id);
        } catch {
          /* kolon yoksa geç */
        }
      }
    }
    for (const dup of dupes) {
      try {
        await deleteSwap(dup.id);
        deleted += 1;
      } catch (err) {
        console.error('Mükerrer pazar değişimi silinemedi:', dup.id, err);
      }
    }
  }
  return deleted;
}

/**
 * Satılmış pazar ilanlarından değişim kaydı eksik olanları tamamlar.
 * Önce toplu kontrol — her istekte yeni kopya üretmez.
 */
export async function syncMissingMarketSaleSwaps(prefetched?: {
  listings: ShiftMarketListing[];
  swaps: ShiftSwap[];
}): Promise<number> {
  try {
    const listings =
      prefetched?.listings ?? (await (await import('./market-server')).fetchListings(150));
    const sold = listings.filter(
      (listing) => listing.status === 'sold' && Boolean(listing.soldToName?.trim())
    );
    if (sold.length === 0) return 0;

    const existing = prefetched?.swaps ?? (await fetchSwapsRaw(2000));
    const existingIds = new Set(
      existing
        .filter((s) => isMarketSwap(s))
        .map((s) => marketListingIdOfSwap(s))
        .filter((id): id is string => Boolean(id))
    );

    let created = 0;
    for (const listing of sold) {
      if (existingIds.has(listing.id)) continue;
      const swap = await recordMarketSaleAsSwap(listing);
      if (swap) {
        existingIds.add(listing.id);
        created += 1;
      }
    }
    return created;
  } catch (err) {
    console.error('Pazar satışları değişim senkronu başarısız:', err);
    return 0;
  }
}

/** Çizelge uygulaması için ham liste (senkron/cleanup yok — yan etki olmasın). */
export async function fetchSwapsForSchedule(
  limit = 500,
  listingsPromise?: Promise<ShiftMarketListing[] | null>
): Promise<ShiftSwap[]> {
  const fetchLimit = Math.max(limit, 2000);
  const [swaps, listings] = await Promise.all([fetchSwapsRaw(fetchLimit), listingsPromise]);
  let created = 0;
  try {
    created = await syncMissingMarketSaleSwaps(listings ? { listings, swaps } : undefined);
  } catch (err) {
    console.error('Eksik pazar değişimi senkronu başarısız:', err);
  }
  return dedupeSwaps(created > 0 ? await fetchSwapsRaw(fetchLimit) : swaps);
}

/** Değişim sayfası: mükerrerleri temizle, eksik pazar kaydını tamamla, tekilleştir. */
export async function fetchSwaps(limit = 100): Promise<ShiftSwap[]> {
  try {
    await cleanupDuplicateMarketSwaps();
  } catch (err) {
    console.error('Mükerrer değişim temizliği başarısız:', err);
  }
  await syncMissingMarketSaleSwaps();
  const swaps = dedupeSwaps(await fetchSwapsRaw(Math.max(limit, 500)));
  return swaps.slice(0, limit);
}

function legacyInsertRow(payload: {
  requesterName: string;
  partnerName: string;
  requesterDate: string | null;
  partnerDate: string;
  requesterSlot: string | null;
  partnerSlot: string | null;
  note: string | null;
}) {
  return {
    requester_name: payload.requesterName,
    partner_name: payload.partnerName,
    requester_date: payload.requesterDate,
    partner_date: payload.partnerDate,
    requester_slot: payload.requesterSlot,
    partner_slot: payload.partnerSlot,
    note: payload.note,
  };
}

function fullInsertRow(payload: {
  requesterName: string;
  partnerName: string;
  requesterDate: string | null;
  partnerDate: string;
  requesterSlot: string | null;
  partnerSlot: string | null;
  requesterShifts: SwapShiftItem[];
  partnerShifts: SwapShiftItem[];
  vacatedShifts?: SwapShiftItem[];
  note: string | null;
  source?: ShiftSwapSource;
  marketListingId?: string | null;
  soldPrice?: number | null;
}) {
  return {
    ...legacyInsertRow(payload),
    requester_shifts: payload.requesterShifts,
    partner_shifts: payload.partnerShifts,
    vacated_shifts: payload.vacatedShifts ?? [],
    source: payload.source ?? 'swap',
    market_listing_id: payload.marketListingId ?? null,
    sold_price: payload.soldPrice ?? null,
  };
}

function canUseLocalFallback(): boolean {
  return !process.env.VERCEL;
}

export async function createSwap(input: CreateShiftSwapInput): Promise<ShiftSwap> {
  const { requesterShifts, partnerShifts, vacatedShifts, oneWay, transferMode } =
    normalizeCreateSwapInput(input);
  const legacy = legacyFromShifts(requesterShifts, partnerShifts);
  const source: ShiftSwapSource =
    input.source === 'market' || Boolean(input.marketListingId) ? 'market' : 'swap';

  if (transferMode === 'take' && partnerShifts.length === 0) {
    throw new Error('En az bir alınacak vardiya seçin');
  }
  if (transferMode === 'give' && requesterShifts.length === 0) {
    throw new Error('En az bir verilecek vardiya seçin');
  }
  if (transferMode === 'swap' && (partnerShifts.length === 0 || requesterShifts.length === 0)) {
    throw new Error('Alınacak ve verilecek vardiyaları seçin');
  }

  const noteWithVacate = attachVacatedShiftsToNote(input.note?.trim() ?? null, vacatedShifts);

  const payload = {
    requesterName: input.requesterName.trim(),
    partnerName: input.partnerName.trim(),
    requesterDate: legacy.requesterDate,
    partnerDate: legacy.partnerDate,
    requesterSlot: legacy.requesterSlot,
    partnerSlot: legacy.partnerSlot,
    requesterShifts,
    partnerShifts,
    vacatedShifts,
    note: noteWithVacate,
    oneWay,
    source,
    marketListingId: input.marketListingId?.trim() || null,
    soldPrice: input.soldPrice ?? null,
  };

  if (!payload.partnerDate && !payload.requesterDate) {
    throw new Error('Vardiya tarihi gerekli');
  }

  if (payload.marketListingId) {
    const existing = await findSwapByMarketListingId(payload.marketListingId);
    if (existing) return existing;
  }

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) {
      throw new Error('Supabase yapılandırılmamış');
    }
    return createLocalSwap(payload);
  }

  const supabase = getServiceClient();
  const fullRow = fullInsertRow(payload);
  let { data, error } = await supabase.from('shift_swaps').insert(fullRow).select('*').single();

  if (error && isMissingColumnError(error)) {
    // Eksik kolonlarda bile market_listing_id yazmayı dene (mükerrer engeli)
    const withListing = {
      ...legacyInsertRow(payload),
      requester_shifts: payload.requesterShifts,
      partner_shifts: payload.partnerShifts,
      ...(payload.marketListingId
        ? { market_listing_id: payload.marketListingId, source: payload.source }
        : {}),
    };
    const retry = await supabase.from('shift_swaps').insert(withListing).select('*').single();
    data = retry.data;
    error = retry.error;

    if (error && isMissingColumnError(error) && payload.marketListingId) {
      const withoutMarket = {
        ...legacyInsertRow(payload),
        requester_shifts: payload.requesterShifts,
        partner_shifts: payload.partnerShifts,
      };
      const retry2 = await supabase.from('shift_swaps').insert(withoutMarket).select('*').single();
      data = retry2.data;
      error = retry2.error;
    }

    if (error && isMissingColumnError(error)) {
      const multi =
        payload.requesterShifts.length > 1 ||
        payload.partnerShifts.length > 1 ||
        payload.requesterShifts.some((s) => s.date !== payload.requesterDate) ||
        payload.partnerShifts.some((s) => s.date !== payload.partnerDate);
      if (multi) {
        throw new Error(
          'Veritabanı çoklu vardiya değişimini desteklemiyor. Supabase’de 0015_shift_swaps_multi.sql migration’ını çalıştırın.'
        );
      }

      const legacyRow = legacyInsertRow(payload);
      const legacyResult = await supabase.from('shift_swaps').insert(legacyRow).select('*').single();
      if (legacyResult.error) {
        throw new Error(legacyResult.error.message ?? 'Vardiya değişimi kaydedilemedi');
      }
      if (legacyResult.data) {
        return {
          ...mapRow(legacyResult.data),
          source: payload.source,
          marketListingId: payload.marketListingId,
          soldPrice: payload.soldPrice,
        };
      }
    } else if (!error && data) {
      return {
        ...mapRow(data),
        source: payload.source,
        marketListingId: payload.marketListingId,
        soldPrice: payload.soldPrice,
      };
    }
  }

  if (!error && data) return mapRow(data);

  if (error) {
    if (error.code === '23505' && payload.marketListingId) {
      const existing = await findSwapByMarketListingId(payload.marketListingId);
      if (existing) return existing;
    }
    if (error.code === '42P01') {
      throw new Error(
        'shift_swaps tablosu bulunamadı. Supabase’de 0012_shift_swaps.sql migration’ını çalıştırın.'
      );
    }
    throw new Error(error.message ?? 'Vardiya değişimi kaydedilemedi');
  }

  if (canUseLocalFallback()) {
    return createLocalSwap(payload);
  }

  throw new Error('Vardiya değişimi kaydedilemedi');
}

export async function findSwapByMarketListingId(listingId: string): Promise<ShiftSwap | null> {
  if (!listingId.trim()) return null;

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return null;
    return findLocalSwapByMarketListingId(listingId);
  }

  const matchInList = (swaps: ShiftSwap[]) =>
    swaps.find(
      (s) =>
        s.marketListingId === listingId || parseMarketListingIdFromNote(s.note) === listingId
    ) ?? null;

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from('shift_swaps')
    .select('*')
    .eq('market_listing_id', listingId)
    .limit(1)
    .maybeSingle();

  if (!error && data) return mapRow(data);

  if (error && isMissingColumnError(error) && canUseLocalFallback()) {
    return findLocalSwapByMarketListingId(listingId);
  }

  // Kolon yoksa veya eski kayıtlarda market_listing_id boşsa note / source ile bul
  if (!error || (error && isMissingColumnError(error))) {
    const found = matchInList(await fetchSwapsRaw(2000));
    if (found) return found;
  }

  if (canUseLocalFallback()) return findLocalSwapByMarketListingId(listingId);
  return null;
}

export async function fetchSwapById(id: string): Promise<ShiftSwap | null> {
  if (!id.trim()) return null;

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return null;
    return findLocalSwapById(id);
  }

  const supabase = getServiceClient();
  const { data, error } = await supabase.from('shift_swaps').select('*').eq('id', id).maybeSingle();
  if (!error && data) return mapRow(data);
  if (canUseLocalFallback()) return findLocalSwapById(id);
  return null;
}

/** Satılan pazar ilanını değişim geçmişine yazar (idempotent). */
export async function recordMarketSaleAsSwap(
  listing: ShiftMarketListing
): Promise<ShiftSwap | null> {
  const input = marketListingToSwapInput(listing);
  if (!input) return null;
  try {
    return await createSwap(input);
  } catch (err) {
    console.error('Pazar satışı değişim kaydı oluşturulamadı:', err);
    return null;
  }
}

export async function deleteSwap(id: string): Promise<void> {
  if (!id.trim()) throw new Error('Geçersiz kayıt');

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) {
      throw new Error('Supabase yapılandırılmamış');
    }
    await deleteLocalSwap(id);
    return;
  }

  const supabase = getServiceClient();
  const { error, count } = await supabase
    .from('shift_swaps')
    .delete({ count: 'exact' })
    .eq('id', id);

  if (error) throw new Error(error.message ?? 'Değişim iptal edilemedi');
  if (count === 0 && canUseLocalFallback()) {
    await deleteLocalSwap(id);
    return;
  }
  if (count === 0) throw new Error('Değişim kaydı bulunamadı');
}

function assertCanRequestCancel(swap: ShiftSwap): void {
  if (swap.cancelRequestedAt) {
    throw new Error('Bu değişim için zaten iptal talebi gönderildi');
  }
}

export async function requestSwapCancel(swapId: string, requestedBy?: string): Promise<ShiftSwap> {
  const requesterLabel = requestedBy?.trim() || 'Belirtilmedi';
  if (!swapId.trim()) throw new Error('Geçersiz kayıt');

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    const swaps = await listLocalSwaps(500);
    const swap = swaps.find((s) => s.id === swapId);
    if (!swap) throw new Error('Değişim kaydı bulunamadı');
    assertCanRequestCancel(swap);
    return requestLocalSwapCancel(swapId, requesterLabel);
  }

  const supabase = getServiceClient();
  const { data: row, error: fetchError } = await supabase
    .from('shift_swaps')
    .select('*')
    .eq('id', swapId)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message ?? 'Kayıt okunamadı');
  if (!row) {
    if (canUseLocalFallback()) {
      const swaps = await listLocalSwaps(500);
      const swap = swaps.find((s) => s.id === swapId);
      if (!swap) throw new Error('Değişim kaydı bulunamadı');
      assertCanRequestCancel(swap);
      return requestLocalSwapCancel(swapId, requesterLabel);
    }
    throw new Error('Değişim kaydı bulunamadı');
  }

  const swap = mapRow(row);
  assertCanRequestCancel(swap);

  const { data, error } = await supabase
    .from('shift_swaps')
    .update({
      cancel_requested_at: new Date().toISOString(),
      cancel_requested_by: requesterLabel,
    })
    .eq('id', swapId)
    .select('*')
    .maybeSingle();

  if (error) {
    if (isMissingColumnError(error)) {
      throw new Error(
        'İptal talebi desteklenmiyor. Supabase’de 0019_shift_swaps_cancel_update.sql migration’ını çalıştırın.'
      );
    }
    if (/row-level security|RLS/i.test(error.message ?? '')) {
      throw new Error(
        'İptal talebi kaydedilemedi (yetki). Supabase’de 0019_shift_swaps_cancel_update.sql migration’ını çalıştırın.'
      );
    }
    throw new Error(error.message ?? 'İptal talebi gönderilemedi');
  }

  if (!data) {
    throw new Error(
      'İptal talebi kaydedilemedi. Supabase’de 0019_shift_swaps_cancel_update.sql migration’ını çalıştırın.'
    );
  }

  return mapRow(data);
}

export async function fetchPendingCancelRequests(limit = 50): Promise<ShiftSwap[]> {
  if (!isSupabaseConfigured()) {
    return listLocalPendingCancelRequests(limit);
  }

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from('shift_swaps')
    .select('*')
    .not('cancel_requested_at', 'is', null)
    .order('cancel_requested_at', { ascending: false })
    .limit(limit);

  if (error) {
    if (isMissingColumnError(error)) {
      if (canUseLocalFallback()) return listLocalPendingCancelRequests(limit);
      throw new Error(
        'İptal talebi kolonları yok. Supabase’de 0019_shift_swaps_cancel_update.sql çalıştırın.'
      );
    }
    if (canUseLocalFallback()) return listLocalPendingCancelRequests(limit);
    throw new Error(error.message ?? 'İptal talepleri okunamadı');
  }

  return (data ?? []).map(mapRow);
}

export async function approveSwapCancel(swapId: string): Promise<void> {
  const swap = await fetchSwapById(swapId);
  await deleteSwap(swapId);

  if (swap && isMarketSwap(swap)) {
    const listingId = swap.marketListingId ?? parseMarketListingIdFromNote(swap.note);
    if (listingId) {
      const { revertMarketSale } = await import('./market-server');
      await revertMarketSale(listingId);
    }
  }
}

export async function rejectSwapCancel(swapId: string): Promise<ShiftSwap> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return rejectLocalSwapCancel(swapId);
  }

  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from('shift_swaps')
    .update({
      cancel_requested_at: null,
      cancel_requested_by: null,
    })
    .eq('id', swapId)
    .select('*')
    .single();

  if (error) {
    if (canUseLocalFallback()) return rejectLocalSwapCancel(swapId);
    throw new Error(error.message ?? 'Talep reddedilemedi');
  }

  return mapRow(data);
}

export async function fetchDriverNamesForMonth(year: number, month: number): Promise<string[]> {
  const { fetchScheduleWithSwaps } = await import('./supabase-server');
  const schedule = await fetchScheduleWithSwaps(year, month);
  if (!schedule) return [];
  const names = new Set<string>();
  schedule.entries.forEach((e) => names.add(e.driverName));
  return Array.from(names).sort((a, b) => a.localeCompare(b, 'tr'));
}
