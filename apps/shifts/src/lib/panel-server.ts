import { createClient } from '@supabase/supabase-js';
import {
  createLocalBoarding,
  deleteLocalBoardings,
  listLocalBoardings,
  updateLocalBoarding,
} from './local-panel-store';
import { PANEL_FARE_TRY } from './panel-stops';
import type { BoardingEntry, CreateBoardingInput } from './panel-types';
import { buildBoardingMessage, todayIsoDateIstanbul } from './panel-utils';

const TABLE = 'shift_boardings';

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

function mapRow(row: Record<string, unknown>): BoardingEntry {
  return {
    id: row.id as string,
    tripDate: row.trip_date as string,
    personnelName: row.personnel_name as string,
    boardingStop: row.boarding_stop as string,
    alightingStop: row.alighting_stop as string,
    offRoute: (row.off_route as string | null) ?? null,
    women: Number(row.women) || 0,
    men: Number(row.men) || 0,
    children: Number(row.children) || 0,
    paymentMethod: (row.payment_method as string) || 'ONAYLANDI',
    priceTry: Number(row.price_try) || PANEL_FARE_TRY,
    messageText: (row.message_text as string) || '',
    createdAt: row.created_at as string,
  };
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  return error?.code === '42P01' || /relation .* does not exist/i.test(error?.message ?? '');
}

export async function listBoardings(tripDate?: string): Promise<BoardingEntry[]> {
  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) return [];
    return listLocalBoardings(tripDate);
  }

  try {
    const supabase = getServiceClient();
    let query = supabase.from(TABLE).select('*').order('created_at', { ascending: false }).limit(2000);
    if (tripDate) query = query.eq('trip_date', tripDate);
    const { data, error } = await query;
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return listLocalBoardings(tripDate);
      }
      if (isMissingTableError(error)) {
        throw new Error(
          'shift_boardings tablosu yok. Supabase’de 0032_shift_boardings.sql migration’ını çalıştırın.'
        );
      }
      throw new Error(error.message);
    }
    return (data ?? []).map(mapRow);
  } catch (err) {
    if (canUseLocalFallback()) return listLocalBoardings(tripDate);
    throw err;
  }
}

export async function createBoarding(input: CreateBoardingInput): Promise<BoardingEntry> {
  const payload = normalizeBoardingInput(input);

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return createLocalBoarding(payload);
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(TABLE)
      .insert({
        trip_date: payload.tripDate,
        personnel_name: payload.personnelName,
        boarding_stop: payload.boardingStop,
        alighting_stop: payload.alightingStop,
        off_route: payload.offRoute,
        women: payload.women,
        men: payload.men,
        children: payload.children,
        payment_method: 'ONAYLANDI',
        price_try: payload.priceTry,
        message_text: buildBoardingMessage(payload),
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return createLocalBoarding(payload);
      }
      if (isMissingTableError(error)) {
        throw new Error(
          'shift_boardings tablosu yok. Supabase’de 0032_shift_boardings.sql migration’ını çalıştırın.'
        );
      }
      throw new Error(error.message);
    }
    return mapRow(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback() && !(err instanceof Error && err.message.includes('migration'))) {
      return createLocalBoarding(payload);
    }
    throw err;
  }
}

function normalizeBoardingInput(input: CreateBoardingInput): CreateBoardingInput & {
  tripDate: string;
  priceTry: number;
  offRoute: string | null;
  viaStops: string[];
} {
  const personnelName = input.personnelName.trim();
  const boardingStop = input.boardingStop.trim();
  const alightingStop = input.alightingStop.trim();
  if (!personnelName) throw new Error('Personel seçin');
  if (!boardingStop) throw new Error('Biniş durağı seçin');
  if (!alightingStop) throw new Error('İniş durağı seçin');

  const women = Math.max(0, Math.floor(Number(input.women) || 0));
  const men = Math.max(0, Math.floor(Number(input.men) || 0));
  const children = Math.max(0, Math.floor(Number(input.children) || 0));
  const total = women + men + children;
  if (total <= 0) throw new Error('En az bir yolcu seçin');
  if (total > 3) throw new Error('En fazla 3 yolcu');

  const tripDate = input.tripDate?.trim() || todayIsoDateIstanbul();
  const rawPrice = Number(input.priceTry);
  const priceTry = Number.isFinite(rawPrice)
    ? Math.round(Math.max(0, rawPrice) * 100) / 100
    : PANEL_FARE_TRY;
  const viaStops = (input.viaStops ?? []).map((s) => s.trim()).filter(Boolean);
  const offRoute = input.offRoute?.trim() || null;

  return {
    tripDate,
    personnelName,
    boardingStop,
    alightingStop,
    viaStops,
    offRoute,
    women,
    men,
    children,
    priceTry,
  };
}

export async function updateBoarding(
  id: string,
  input: CreateBoardingInput
): Promise<BoardingEntry> {
  const boardingId = id.trim();
  if (!boardingId) throw new Error('Kayıt seçilmedi');
  const payload = normalizeBoardingInput(input);
  const messageText = buildBoardingMessage(payload);

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return updateLocalBoarding(boardingId, payload);
  }

  try {
    const supabase = getServiceClient();
    const { data: existing, error: fetchError } = await supabase
      .from(TABLE)
      .select('*')
      .eq('id', boardingId)
      .maybeSingle();

    if (fetchError) {
      if (isMissingTableError(fetchError) && canUseLocalFallback()) {
        return updateLocalBoarding(boardingId, payload);
      }
      throw new Error(fetchError.message);
    }
    if (!existing) throw new Error('Kayıt bulunamadı');

    const row = mapRow(existing as Record<string, unknown>);
    if (row.personnelName.trim() !== payload.personnelName) {
      throw new Error('Bu kayıt sana ait değil; sadece kendi kaydını güncelleyebilirsin.');
    }

    const { data, error } = await supabase
      .from(TABLE)
      .update({
        trip_date: payload.tripDate,
        boarding_stop: payload.boardingStop,
        alighting_stop: payload.alightingStop,
        off_route: payload.offRoute,
        women: payload.women,
        men: payload.men,
        children: payload.children,
        price_try: payload.priceTry,
        message_text: messageText,
      })
      .eq('id', boardingId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapRow(data as Record<string, unknown>);
  } catch (err) {
    if (canUseLocalFallback() && !(err instanceof Error && err.message.includes('migration'))) {
      return updateLocalBoarding(boardingId, payload);
    }
    throw err;
  }
}

export async function deleteBoardings(ids: string[]): Promise<number> {
  const unique = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  if (unique.length === 0) throw new Error('Silinecek kayıt seçin');

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return deleteLocalBoardings(unique);
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase.from(TABLE).delete().in('id', unique).select('id');
    if (error) {
      if (isMissingTableError(error) && canUseLocalFallback()) {
        return deleteLocalBoardings(unique);
      }
      if (isMissingTableError(error)) {
        throw new Error(
          'shift_boardings tablosu yok. Supabase’de 0032_shift_boardings.sql migration’ını çalıştırın.'
        );
      }
      throw new Error(error.message);
    }
    return (data ?? []).length;
  } catch (err) {
    if (canUseLocalFallback() && !(err instanceof Error && err.message.includes('migration'))) {
      return deleteLocalBoardings(unique);
    }
    throw err;
  }
}
