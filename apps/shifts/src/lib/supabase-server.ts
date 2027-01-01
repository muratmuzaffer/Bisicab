import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { ScheduleData, ShiftScheduleEntry, ShiftScheduleMonth } from './types';
import { listLocalMonths, loadLocalSchedule } from './local-schedule-store';
import { dedupeScheduleEntries } from './dedupe';
import { normalizeShiftTimes, repairKnownPdfDurations } from './shift-styles';
import { applySwapsToEntries, isMarketSwap, marketListingIdOfSwap, swapsForMonth } from './swap-utils';

function mapMonth(row: Record<string, unknown>): ShiftScheduleMonth {
  return {
    id: row.id as string,
    year: row.year as number,
    month: row.month as number,
    title: (row.title as string | null) ?? null,
    pdfUrl: (row.pdf_url as string | null) ?? null,
    pdfFilename: (row.pdf_filename as string | null) ?? null,
    published: row.published as boolean,
  };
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

export function createSupabaseServer() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Parameters<typeof cookieStore.set>[2] }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            /* server component */
          }
        },
      },
    }
  );
}

function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

async function fetchScheduleFromSupabase(year: number, month: number): Promise<ScheduleData | null> {
  const supabase = createSupabaseServer();

  const { data: monthRow } = await supabase
    .from('shift_schedule_months')
    .select('*')
    .eq('year', year)
    .eq('month', month)
    .eq('published', true)
    .maybeSingle();

  if (!monthRow) return null;

  const { data: entries } = await supabase
    .from('shift_schedule_entries')
    .select('*')
    .eq('schedule_month_id', monthRow.id)
    .order('shift_date')
    .order('start_time');

  return {
    month: mapMonth(monthRow),
    entries: dedupeScheduleEntries((entries ?? []).map(mapEntry)),
  };
}

function finalizeSchedule(schedule: ScheduleData): ScheduleData {
  return {
    ...schedule,
    entries: repairKnownPdfDurations(dedupeScheduleEntries(schedule.entries)),
  };
}

export async function fetchSchedule(year: number, month: number): Promise<ScheduleData | null> {
  // Vardiya yaz / PDF yayınları Supabase’e gider; çizelge·değişim·kazanç hep oradan okusun.
  // Yerel JSON yalnızca remote yoksa (veya ay yayınlanmamışsa) yedek.
  if (isSupabaseConfigured()) {
    const remote = await fetchScheduleFromSupabase(year, month);
    if (remote) return finalizeSchedule(remote);
  }

  const local = await loadLocalSchedule(year, month);
  if (local) return finalizeSchedule(local);

  return null;
}

export async function fetchScheduleWithSwaps(
  year: number,
  month: number
): Promise<ScheduleData | null> {
  const [{ fetchSwapsForSchedule }, { fetchListings }] = await Promise.all([
    import('./swap-server'),
    import('./market-server'),
  ]);
  // Pazar tabloları yoksa çizelge yine çalışsın
  const listingsPromise = fetchListings(200).catch(() => null);
  const [schedule, listings, swaps] = await Promise.all([
    fetchSchedule(year, month),
    listingsPromise,
    fetchSwapsForSchedule(500, listingsPromise),
  ]);
  if (!schedule) return null;

  const monthSwaps = swapsForMonth(swaps, year, month);
  let entries =
    monthSwaps.length > 0
      ? applySwapsToEntries(schedule.entries, monthSwaps)
      : schedule.entries;

  try {
    if (!listings) throw new Error('listings unavailable');
    const { applyMarketSalesToEntries, marketSalesForMonth } = await import('./market-utils');
    const sales = marketSalesForMonth(listings, year, month);
    // Pazar satışları swap kaydı olarak da uygulanır; yalnızca eksik kayıtlar için fallback.
    const covered = new Set(
      monthSwaps
        .filter((s) => isMarketSwap(s))
        .map((s) => marketListingIdOfSwap(s))
        .filter((id): id is string => Boolean(id))
    );
    const orphanSales = sales.filter((listing) => !covered.has(listing.id));
    if (orphanSales.length > 0) {
      entries = applyMarketSalesToEntries(entries, orphanSales);
    }
  } catch {
    /* pazar tabloları yoksa çizelge yine çalışsın */
  }

  if (entries === schedule.entries) return schedule;
  return { ...schedule, entries };
}

export async function fetchAvailableMonths(): Promise<Array<{ year: number; month: number }>> {
  const merged = new Map<string, { year: number; month: number }>();

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServer();
    const { data } = await supabase
      .from('shift_schedule_months')
      .select('year, month')
      .eq('published', true)
      .order('year', { ascending: false })
      .order('month', { ascending: false });

    for (const row of data ?? []) {
      merged.set(`${row.year}-${row.month}`, row);
    }
  }

  // Supabase’de olmayan ayları (ör. yalnızca yerel Temmuz) da listeye ekle.
  for (const row of await listLocalMonths()) {
    merged.set(`${row.year}-${row.month}`, row);
  }

  return Array.from(merged.values()).sort((a, b) => b.year - a.year || b.month - a.month);
}

export async function fetchAllDriverNames(year: number, month: number): Promise<string[]> {
  const schedule = await fetchSchedule(year, month);
  if (!schedule) return [];

  const names = new Set<string>();
  schedule.entries.forEach((e) => names.add(e.driverName));
  return Array.from(names).sort((a, b) => a.localeCompare(b, 'tr'));
}
