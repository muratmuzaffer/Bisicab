import { createClient } from '@supabase/supabase-js';
import { listDriverAccounts } from '@/lib/driver-auth-server';
import { readDriverSession } from '@/lib/driver-session';
import { buildSlotLabel, normalizeShiftTimes, resolveShiftTimes } from '@/lib/shift-styles';
import type { ShiftDuration, ShiftScheduleEntry } from '@/lib/types';
import { isScheduleEditor } from '@/lib/user-restrictions';
import { namesMatch, preferDriverDisplayName } from '@/lib/utils';

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

function mapEntry(row: Record<string, unknown>): ShiftScheduleEntry {
  return normalizeShiftTimes({
    id: row.id as string,
    scheduleMonthId: row.schedule_month_id as string,
    driverName: row.driver_name as string,
    shiftDate: row.shift_date as string,
    startTime: (row.start_time as string | null)?.slice(0, 5) ?? null,
    endTime: (row.end_time as string | null)?.slice(0, 5) ?? null,
    durationHours: row.duration_hours as 4 | 8,
    slotLabel: (row.slot_label as string | null) ?? null,
    notes: (row.notes as string | null) ?? null,
  });
}

/** Çizelge + hesap adları (yazım farkı tekilleştirilir). */
export async function listEditorDriverNames(
  year: number,
  month: number
): Promise<string[]> {
  const supabase = getServiceClient();
  const names: string[] = [];

  const { data: monthRow } = await supabase
    .from('shift_schedule_months')
    .select('id')
    .eq('year', year)
    .eq('month', month)
    .maybeSingle();

  if (monthRow) {
    const { data } = await supabase
      .from('shift_schedule_entries')
      .select('driver_name')
      .eq('schedule_month_id', monthRow.id);
    for (const row of data ?? []) names.push(String(row.driver_name));
  }

  try {
    const accounts = await listDriverAccounts();
    for (const account of accounts) {
      if (account.isActive && account.driverName.trim()) {
        names.push(account.driverName.trim());
      }
    }
  } catch {
    /* hesap listesi yoksa çizelge adlarıyla devam */
  }

  const unique: string[] = [];
  for (const name of names) {
    const idx = unique.findIndex((existing) => namesMatch(existing, name));
    if (idx < 0) {
      unique.push(name);
      continue;
    }
    unique[idx] = preferDriverDisplayName(unique[idx]!, name);
  }
  return unique.sort((a, b) => a.localeCompare(b, 'tr'));
}

export function requireScheduleEditorSession(): { accountId: string; driverName: string } {
  const session = readDriverSession();
  if (!session?.driverName || !isScheduleEditor(session.driverName)) {
    throw new Error('Bu işlem için yetkiniz yok');
  }
  return { accountId: session.accountId, driverName: session.driverName };
}

async function ensurePublishedMonth(year: number, month: number): Promise<string> {
  const supabase = getServiceClient();
  const { data: existing, error } = await supabase
    .from('shift_schedule_months')
    .select('id, published')
    .eq('year', year)
    .eq('month', month)
    .maybeSingle();
  if (error) throw new Error(error.message);

  if (existing) {
    if (!existing.published) {
      const { error: pubErr } = await supabase
        .from('shift_schedule_months')
        .update({ published: true, updated_at: new Date().toISOString() })
        .eq('id', existing.id);
      if (pubErr) throw new Error(pubErr.message);
    }
    return existing.id as string;
  }

  const title = `${year}-${String(month).padStart(2, '0')} Vardiya Çizelgesi`;
  const { data: inserted, error: insertErr } = await supabase
    .from('shift_schedule_months')
    .insert({ year, month, title, published: true })
    .select('id')
    .single();
  if (insertErr || !inserted) throw new Error(insertErr?.message ?? 'Ay oluşturulamadı');
  return inserted.id as string;
}

/** Çizelgedeki yazımla eşleşen kanonik isim (YILDIRIM vs Yıldırım). */
async function resolveCanonicalDriverName(
  monthId: string,
  inputName: string
): Promise<string> {
  const supabase = getServiceClient();
  const { data } = await supabase
    .from('shift_schedule_entries')
    .select('driver_name')
    .eq('schedule_month_id', monthId);

  const names = [...new Set((data ?? []).map((r) => String(r.driver_name)))];
  const hit = names.find((n) => namesMatch(n, inputName));
  return hit ?? inputName.trim();
}

/** Slot saatleri aydan aya değişebilir (Aralık 2026'dan beri B1 10:00–18:00): ayın kendi saatini kullan. */
async function publishedSlotTimes(monthId: string, slot: string, hours: ShiftDuration) {
  const { data } = await getServiceClient()
    .from('shift_schedule_entries')
    .select('*')
    .eq('schedule_month_id', monthId)
    .eq('duration_hours', hours);
  const match = (data ?? [])
    .map((row) => mapEntry(row as Record<string, unknown>))
    .find((e) => e.slotLabel?.split(' ')[0] === slot && e.startTime && e.endTime);
  return match ? { start: match.startTime!, end: match.endTime!, hours } : null;
}

export async function createEditorScheduleEntry(input: {
  driverName: string;
  shiftDate: string;
  durationHours: ShiftDuration;
  slot?: string;
}): Promise<ShiftScheduleEntry> {
  requireScheduleEditorSession();

  const driverName = input.driverName.trim();
  if (!driverName) throw new Error('Sürücü adı gerekli');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.shiftDate)) {
    throw new Error('Geçersiz tarih');
  }
  if (input.durationHours !== 4 && input.durationHours !== 8) {
    throw new Error('Süre 4 veya 8 olmalı');
  }

  const year = Number(input.shiftDate.slice(0, 4));
  const month = Number(input.shiftDate.slice(5, 7));
  const monthId = await ensurePublishedMonth(year, month);
  const canonicalName = await resolveCanonicalDriverName(monthId, driverName);

  const slot =
    input.slot?.trim() ||
    (input.durationHours === 8 ? 'B1' : 'F1');
  const times =
    (await publishedSlotTimes(monthId, slot, input.durationHours)) ??
    resolveShiftTimes(slot, input.durationHours);
  const slotLabel = buildSlotLabel(slot, times.hours);

  const supabase = getServiceClient();

  // Aynı gün aynı kişi için tek kayıt: varsa güncelle
  const { data: dayRows } = await supabase
    .from('shift_schedule_entries')
    .select('*')
    .eq('schedule_month_id', monthId)
    .eq('shift_date', input.shiftDate);

  const sameDay = (dayRows ?? []).find((r) => namesMatch(String(r.driver_name), canonicalName));

  const payload = {
    schedule_month_id: monthId,
    driver_name: canonicalName,
    shift_date: input.shiftDate,
    start_time: `${times.start}:00`,
    end_time: `${times.end}:00`,
    duration_hours: times.hours,
    slot_label: slotLabel,
  };

  if (sameDay) {
    const { data, error } = await supabase
      .from('shift_schedule_entries')
      .update(payload)
      .eq('id', sameDay.id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Güncellenemedi');
    return mapEntry(data as Record<string, unknown>);
  }

  const { data, error } = await supabase
    .from('shift_schedule_entries')
    .insert(payload)
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Eklenemedi');
  return mapEntry(data as Record<string, unknown>);
}

export async function deleteEditorScheduleEntry(id: string): Promise<void> {
  requireScheduleEditorSession();
  if (!id.trim()) throw new Error('id gerekli');
  const supabase = getServiceClient();
  const { error } = await supabase.from('shift_schedule_entries').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function listMonthEntriesForEditor(
  year: number,
  month: number
): Promise<ShiftScheduleEntry[]> {
  requireScheduleEditorSession();
  const supabase = getServiceClient();
  const { data: monthRow } = await supabase
    .from('shift_schedule_months')
    .select('id')
    .eq('year', year)
    .eq('month', month)
    .maybeSingle();
  if (!monthRow) return [];

  const { data, error } = await supabase
    .from('shift_schedule_entries')
    .select('*')
    .eq('schedule_month_id', monthRow.id)
    .order('shift_date', { ascending: true })
    .order('driver_name', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapEntry(row as Record<string, unknown>));
}
