import { createClient } from '@supabase/supabase-js';
import {
  SEED_DEALS,
  createLocalDeal,
  createLocalDealRequest,
  deleteLocalDeal,
  deleteLocalDealRequest,
  findLocalDeal,
  listLocalDeals,
  updateLocalDealStatus,
} from './local-deal-store';
import type {
  AdminDealRequestRow,
  CreateDealInput,
  CreateDealRequestInput,
  Deal,
  DealRequest,
  DealStatus,
} from './deal-types';
import { toPublicDeal, validateDealInput, validateDealRequestInput } from './deal-utils';

const DEALS_TABLE = 'shift_deals';
const REQUESTS_TABLE = 'shift_deal_requests';

function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

function canUseLocalFallback(): boolean {
  return !process.env.VERCEL;
}

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  return (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    /relation .* does not exist|could not find the table/i.test(error?.message ?? '')
  );
}

function migrationHint(): string {
  return 'Fırsatlar tabloları yok. Supabase’de 0027_shift_deals.sql migration’ını çalıştırın.';
}

function mapRequest(row: Record<string, unknown>): DealRequest {
  return {
    id: row.id as string,
    dealId: row.deal_id as string,
    requesterName: row.requester_name as string,
    productUrl: row.product_url as string,
    address: row.address as string,
    note: (row.note as string | null) ?? null,
    createdAt: row.created_at as string,
  };
}

function mapDeal(row: Record<string, unknown>): Deal {
  const requestRows = Array.isArray(row.shift_deal_requests)
    ? (row.shift_deal_requests as Record<string, unknown>[])
    : [];

  return {
    id: row.id as string,
    title: row.title as string,
    storeName: row.store_name as string,
    discountLabel: row.discount_label as string,
    description: (row.description as string | null) ?? null,
    storeUrl: (row.store_url as string | null) ?? null,
    createdByName: row.created_by_name as string,
    status: (row.status as DealStatus) === 'closed' ? 'closed' : 'open',
    createdAt: row.created_at as string,
    requests: requestRows.map(mapRequest).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

async function ensureSeedDealsRemote(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const supabase = getServiceClient();
  const { count, error } = await supabase
    .from(DEALS_TABLE)
    .select('id', { count: 'exact', head: true });
  if (error || (count ?? 0) > 0) return;

  const seeds = [
    {
      id: 'a1111111-1111-4111-8111-111111111111',
      title: 'Zara’da sürücü indirimi',
      store_name: 'Zara',
      discount_label: '%15',
      description:
        'BisiCab sürücüleri için Zara alışverişlerinde %15 indirim. Beğendiğiniz ürünün linkini ve teslimat adresinizi gönderin.',
      store_url: 'https://www.zara.com/tr/',
      created_by_name: 'BisiCab',
      status: 'open',
      created_at: '2026-08-01T10:00:00.000Z',
    },
    {
      id: 'a2222222-2222-4222-8222-222222222222',
      title: 'Seçili ürünlerde uygun fiyat',
      store_name: 'Trendyol',
      discount_label: 'Uygun fiyat',
      description:
        'Sürücüler için uygun fiyatlı ürün desteği. Ürün linkini ve adresinizi iletin; talep admin’e düşer.',
      store_url: 'https://www.trendyol.com/',
      created_by_name: 'BisiCab',
      status: 'open',
      created_at: '2026-08-01T10:05:00.000Z',
    },
  ];

  await supabase.from(DEALS_TABLE).upsert(seeds, { onConflict: 'id' });
}

export async function fetchDeals(limit = 100): Promise<Deal[]> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return [];
    return listLocalDeals(limit);
  }

  try {
    await ensureSeedDealsRemote();
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(DEALS_TABLE)
      .select(`*, ${REQUESTS_TABLE}(*)`)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return listLocalDeals(limit);
      }
      // Migration yoksa seed fırsatları göster (yazma sonra migration ister)
      if (isMissingTableError(error)) return SEED_DEALS.slice(0, limit);
      throw new Error(error.message);
    }

    return (data ?? []).map((row) => mapDeal(row as Record<string, unknown>));
  } catch (err) {
    if (canUseLocalFallback()) return listLocalDeals(limit);
    if (err instanceof Error && /migration/i.test(err.message)) return SEED_DEALS.slice(0, limit);
    return SEED_DEALS.slice(0, limit);
  }
}

export async function fetchPublicDeals(limit = 100) {
  const deals = await fetchDeals(limit);
  return deals.map(toPublicDeal);
}

/** Supabase’de shift_deals tablosu var mı? */
export async function isDealsTableReady(): Promise<boolean> {
  if (!isSupabaseConfigured()) return canUseLocalFallback();
  try {
    const supabase = getServiceClient();
    const { error } = await supabase.from(DEALS_TABLE).select('id', { head: true, count: 'exact' });
    if (!error) return true;
    if (isMissingTableError(error)) return false;
    return false;
  } catch {
    return false;
  }
}

export async function createDeal(input: CreateDealInput): Promise<Deal> {
  const error = validateDealInput(input);
  if (error) throw new Error(error);

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return createLocalDeal(input);
  }

  try {
    const supabase = getServiceClient();
    const { data, error: insertError } = await supabase
      .from(DEALS_TABLE)
      .insert({
        title: input.title.trim(),
        store_name: input.storeName.trim(),
        discount_label: input.discountLabel.trim(),
        description: input.description?.trim() || null,
        store_url: input.storeUrl?.trim() || null,
        created_by_name: input.createdByName.trim(),
        status: 'open',
      })
      .select(`*, ${REQUESTS_TABLE}(*)`)
      .single();

    if (insertError) {
      if (isMissingTableError(insertError) && canUseLocalFallback()) {
        return createLocalDeal(input);
      }
      if (isMissingTableError(insertError)) throw new Error(migrationHint());
      throw new Error(insertError.message);
    }

    return mapDeal(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback()) return createLocalDeal(input);
    throw err;
  }
}

export async function createDealRequest(
  dealId: string,
  input: CreateDealRequestInput
): Promise<Deal> {
  const error = validateDealRequestInput(input);
  if (error) throw new Error(error);

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return createLocalDealRequest(dealId, input);
  }

  try {
    const supabase = getServiceClient();
    const { data: dealRow, error: dealError } = await supabase
      .from(DEALS_TABLE)
      .select('id, status')
      .eq('id', dealId)
      .maybeSingle();

    if (dealError) {
      if (isMissingTableError(dealError) && canUseLocalFallback()) {
        return createLocalDealRequest(dealId, input);
      }
      if (isMissingTableError(dealError)) throw new Error(migrationHint());
      throw new Error(dealError.message);
    }
    if (!dealRow) {
      if (canUseLocalFallback()) {
        const local = await findLocalDeal(dealId);
        if (local) return createLocalDealRequest(dealId, input);
      }
      throw new Error('Fırsat bulunamadı');
    }
    if (dealRow.status !== 'open') throw new Error('Bu fırsat artık talep almıyor');

    const { error: insertError } = await supabase.from(REQUESTS_TABLE).insert({
      deal_id: dealId,
      requester_name: input.requesterName.trim(),
      product_url: input.productUrl.trim(),
      address: input.address.trim(),
      note: input.note?.trim() || null,
    });

    if (insertError) throw new Error(insertError.message);

    const { data, error: fetchError } = await supabase
      .from(DEALS_TABLE)
      .select(`*, ${REQUESTS_TABLE}(*)`)
      .eq('id', dealId)
      .single();

    if (fetchError || !data) throw new Error(fetchError?.message ?? 'Fırsat okunamadı');
    return mapDeal(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback()) return createLocalDealRequest(dealId, input);
    throw err;
  }
}

export async function setDealStatus(dealId: string, status: DealStatus): Promise<Deal> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return updateLocalDealStatus(dealId, status);
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(DEALS_TABLE)
      .update({ status })
      .eq('id', dealId)
      .select(`*, ${REQUESTS_TABLE}(*)`)
      .single();

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return updateLocalDealStatus(dealId, status);
      }
      if (isMissingTableError(error)) throw new Error(migrationHint());
      throw new Error(error.message);
    }
    return mapDeal(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback()) return updateLocalDealStatus(dealId, status);
    if (err instanceof Error && isMissingTableError(err)) throw new Error(migrationHint());
    throw err;
  }
}

export async function removeDeal(dealId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    await deleteLocalDeal(dealId);
    return;
  }

  try {
    const supabase = getServiceClient();
    const { error } = await supabase.from(DEALS_TABLE).delete().eq('id', dealId);
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        await deleteLocalDeal(dealId);
        return;
      }
      throw new Error(error.message);
    }
  } catch (err) {
    if (canUseLocalFallback()) {
      await deleteLocalDeal(dealId);
      return;
    }
    throw err;
  }
}

export async function removeDealRequest(dealId: string, requestId: string): Promise<Deal> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return deleteLocalDealRequest(dealId, requestId);
  }

  try {
    const supabase = getServiceClient();
    const { error } = await supabase
      .from(REQUESTS_TABLE)
      .delete()
      .eq('id', requestId)
      .eq('deal_id', dealId);

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return deleteLocalDealRequest(dealId, requestId);
      }
      throw new Error(error.message);
    }

    const { data, error: fetchError } = await supabase
      .from(DEALS_TABLE)
      .select(`*, ${REQUESTS_TABLE}(*)`)
      .eq('id', dealId)
      .single();

    if (fetchError || !data) throw new Error(fetchError?.message ?? 'Fırsat okunamadı');
    return mapDeal(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback()) return deleteLocalDealRequest(dealId, requestId);
    throw err;
  }
}

export async function fetchAdminDealRequests(): Promise<AdminDealRequestRow[]> {
  const deals = await fetchDeals(200);
  const rows: AdminDealRequestRow[] = [];
  for (const deal of deals) {
    for (const request of deal.requests) {
      rows.push({
        requestId: request.id,
        dealId: deal.id,
        requesterName: request.requesterName,
        productUrl: request.productUrl,
        address: request.address,
        note: request.note,
        createdAt: request.createdAt,
        dealTitle: deal.title,
        storeName: deal.storeName,
        discountLabel: deal.discountLabel,
        dealStatus: deal.status,
      });
    }
  }
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
