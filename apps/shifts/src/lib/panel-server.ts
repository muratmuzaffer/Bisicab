import { createClient } from '@supabase/supabase-js';
import {
  createLocalBoarding,
  deleteLocalBoardings,
  listLocalBoardings,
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
  const personnelName = input.personnelName.trim();
  const boardingStop = input.boardingStop.trim();
  const alightingStop = input.alightingStop.trim();
  if (!personnelName) throw new Error('Personel seçin');
  if (!boardingStop) throw new Error('Biniş durağı seçin');
  if (!alightingStop) throw new Error('İniş durağı seçin');
  if (boardingStop === alightingStop) throw new Error('Biniş ve iniş aynı olamaz');

  const women = Math.max(0, Math.floor(Number(input.women) || 0));
  const men = Math.max(0, Math.floor(Number(input.men) || 0));
  const children = Math.max(0, Math.floor(Number(input.children) || 0));
  const total = women + men + children;
  if (total <= 0) throw new Error('En az bir yolcu seçin');
  if (total > 3) throw new Error('En fazla 3 yolcu');

  const tripDate = input.tripDate?.trim() || todayIsoDateIstanbul();
  const priceTry = input.priceTry ?? PANEL_FARE_TRY;
  const offRoute = input.offRoute?.trim() || null;
  const messageText = buildBoardingMessage({
    tripDate,
    personnelName,
    boardingStop,
    alightingStop,
    offRoute,
    women,
    men,
    children,
    priceTry,
  });

  const payload: CreateBoardingInput = {
    tripDate,
    personnelName,
    boardingStop,
    alightingStop,
    offRoute,
    women,
    men,
    children,
    priceTry,
  };

  if (!isSupabaseConfigured()) {
    if (!canUseLocalFallback()) throw new Error('Supabase yapılandırılmamış');
    return createLocalBoarding(payload);
  }

  try {
    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from(TABLE)
      .insert({
        trip_date: tripDate,
        personnel_name: personnelName,
        boarding_stop: boardingStop,
        alighting_stop: alightingStop,
        off_route: offRoute,
        women,
        men,
        children,
        payment_method: 'ONAYLANDI',
        price_try: priceTry,
        message_text: messageText,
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
