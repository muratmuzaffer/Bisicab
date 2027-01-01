'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Loader2,
  Search,
  Trash2,
  Trophy,
  Wallet,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { useDriverIdentity } from '@/components/driver-identity';
import {
  computeEarningsRanking,
  formatEarningsTl,
  HOURLY_EARNINGS_TL,
  shiftHours,
} from '@/lib/earnings';
import type { ScheduleData, ShiftDuration, ShiftScheduleEntry } from '@/lib/types';
import { isScheduleEditor } from '@/lib/user-restrictions';
import {
  cn,
  DAY_NAMES_TR,
  formatDateTr,
  formatMonthYear,
  formatTime,
  getDaysInMonth,
  namesMatch,
  preferDriverDisplayName,
  toIsoDate,
} from '@/lib/utils';

const SLOTS_8 = ['B1', 'S', 'S1', 'D'] as const;
const SLOTS_4 = ['F1', 'F', 'B', 'O'] as const;

type ListTab = 'day' | 'driver';

export function ScheduleEditClient({
  driverNames: initialDriverNames,
  year,
  month,
}: {
  driverNames: string[];
  year: number;
  month: number;
}) {
  const { name: myName } = useDriverIdentity();
  const allowed = isScheduleEditor(myName);

  const [driverNames, setDriverNames] = useState(initialDriverNames);
  const [driverQuery, setDriverQuery] = useState('');
  const [driverName, setDriverName] = useState('');
  const [shiftDate, setShiftDate] = useState(
    `${year}-${String(month).padStart(2, '0')}-01`
  );
  const [durationHours, setDurationHours] = useState<ShiftDuration>(8);
  const [slot, setSlot] = useState<string>('B1');
  const [rawEntries, setRawEntries] = useState<ShiftScheduleEntry[]>([]);
  const [appliedEntries, setAppliedEntries] = useState<ShiftScheduleEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [listTab, setListTab] = useState<ListTab>('driver');

  const activeYear = Number(shiftDate.slice(0, 4)) || year;
  const activeMonth = Number(shiftDate.slice(5, 7)) || month;
  const daysInMonth = getDaysInMonth(activeYear, activeMonth);

  const slotOptions = useMemo(
    () => (durationHours === 8 ? [...SLOTS_8] : [...SLOTS_4]),
    [durationHours]
  );

  useEffect(() => {
    setSlot(durationHours === 8 ? 'B1' : 'F1');
  }, [durationHours]);

  const filteredDrivers = useMemo(() => {
    const q = driverQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return driverNames;
    return driverNames.filter((n) => n.toLocaleLowerCase('tr-TR').includes(q));
  }, [driverNames, driverQuery]);

  const load = useCallback(async () => {
    if (!allowed) return;
    setLoading(true);
    setError('');
    try {
      const [rawRes, appliedRes] = await Promise.all([
        fetch(`/api/schedule/entries?year=${activeYear}&month=${activeMonth}`, {
          cache: 'no-store',
        }),
        fetch(`/api/schedule?year=${activeYear}&month=${activeMonth}`, {
          cache: 'no-store',
        }),
      ]);
      const rawJson = (await rawRes.json()) as {
        error?: string;
        entries?: ShiftScheduleEntry[];
      };
      const appliedJson = (await appliedRes.json()) as {
        data?: ScheduleData | null;
      };
      if (!rawRes.ok) throw new Error(rawJson.error ?? 'Liste alınamadı');
      const nextRaw = rawJson.entries ?? [];
      setRawEntries(nextRaw);
      setAppliedEntries(appliedJson.data?.entries ?? nextRaw);
      setDriverNames((prev) => {
        const merged = [...prev];
        for (const entry of nextRaw) {
          const idx = merged.findIndex((n) => namesMatch(n, entry.driverName));
          if (idx < 0) merged.push(entry.driverName);
          else merged[idx] = preferDriverDisplayName(merged[idx]!, entry.driverName);
        }
        return merged.sort((a, b) => a.localeCompare(b, 'tr'));
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Liste alınamadı');
    } finally {
      setLoading(false);
    }
  }, [allowed, activeYear, activeMonth]);

  useEffect(() => {
    void load();
  }, [load]);

  const dayRawEntries = useMemo(
    () =>
      rawEntries
        .filter((e) => e.shiftDate === shiftDate)
        .sort((a, b) => a.driverName.localeCompare(b.driverName, 'tr')),
    [rawEntries, shiftDate]
  );

  const driverRawEntries = useMemo(() => {
    if (!driverName) return [];
    return rawEntries
      .filter((e) => namesMatch(e.driverName, driverName))
      .sort((a, b) => a.shiftDate.localeCompare(b.shiftDate));
  }, [rawEntries, driverName]);

  const existingSameDay = useMemo(() => {
    if (!driverName) return null;
    return (
      rawEntries.find(
        (e) => e.shiftDate === shiftDate && namesMatch(e.driverName, driverName)
      ) ?? null
    );
  }, [rawEntries, driverName, shiftDate]);

  const earningsImpact = useMemo(() => {
    if (!driverName) return null;
    const ranking = computeEarningsRanking(appliedEntries);
    const index = ranking.findIndex((row) => namesMatch(row.driverName, driverName));
    if (index < 0) {
      return {
        rank: null as number | null,
        hours: 0,
        earnings: 0,
        shifts: 0,
        draftExtra: durationHours * HOURLY_EARNINGS_TL,
      };
    }
    const row = ranking[index]!;
    return {
      rank: index + 1,
      hours: row.totalHours,
      earnings: row.earnings,
      shifts: row.shiftCount,
      draftExtra: existingSameDay
        ? (durationHours - shiftHours(existingSameDay)) * HOURLY_EARNINGS_TL
        : durationHours * HOURLY_EARNINGS_TL,
    };
  }, [appliedEntries, driverName, durationHours, existingSameDay]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverName) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/schedule/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driverName, shiftDate, durationHours, slot }),
      });
      const json = (await res.json()) as { error?: string; entry?: ShiftScheduleEntry };
      if (!res.ok) throw new Error(json.error ?? 'Kaydedilemedi');
      const verb = existingSameDay ? 'güncellendi' : 'eklendi';
      setMessage(
        `${json.entry?.driverName} · ${formatDateTr(json.entry?.shiftDate ?? shiftDate)} · ${json.entry?.slotLabel} ${verb}. Çizelge, değişim ve kazanç güncellendi.`
      );
      setListTab('driver');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kaydedilemedi');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bu vardiya silinsin mi? Çizelge ve kazançtan da düşer.')) return;
    setDeletingId(id);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/schedule/entries', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Silinemedi');
      setMessage('Vardiya silindi. Çizelge, değişim ve kazanç güncellendi.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Silinemedi');
    } finally {
      setDeletingId(null);
    }
  };

  if (!allowed) {
    return (
      <AppShell title="Vardiya yaz" subtitle="Yetkisiz">
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-danger">
          Bu sayfayı yalnızca yetkili hesap kullanabilir.
        </p>
      </AppShell>
    );
  }

  const listRows = listTab === 'day' ? dayRawEntries : driverRawEntries;

  return (
    <AppShell
      title={
        <>
          <span className="border-b-2 border-brand">Vardiya</span> yaz
        </>
      }
      subtitle={`${formatMonthYear(activeYear, activeMonth)} · ekle / güncelle / sil`}
      maxWidth="3xl"
    >
      <div className="animate-slide-up space-y-6">
        <section className="card overflow-hidden">
          <div className="border-b border-border/70 bg-white px-5 py-5 sm:px-7">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/25">
                <CalendarPlus className="h-5 w-5 text-foreground" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-foreground">
                  {existingSameDay ? 'Vardiyayı güncelle' : 'Vardiya ekle'}
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Çizelge, değişim ve kazanç listesine anında yansır.
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Aynı kişi + aynı gün → üzerine yazar · yoksa yeni satır
              {existingSameDay ? (
                <span className="ml-2 inline-flex rounded-md bg-shift8-light px-2 py-0.5 font-semibold text-shift8-dark">
                  Mevcut: {existingSameDay.slotLabel}
                </span>
              ) : null}
            </p>
          </div>

          <form onSubmit={(e) => void handleSave(e)} className="space-y-5 px-5 py-5 sm:px-7">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground" htmlFor="driver-search">
                Sürücü
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="driver-search"
                  value={driverQuery}
                  onChange={(e) => setDriverQuery(e.target.value)}
                  placeholder="İsim ara…"
                  className="input-field py-2.5 pl-10 pr-3 text-sm"
                />
              </div>
              <div className="max-h-44 overflow-y-auto rounded-xl border border-border/70 bg-muted/40 p-1">
                {filteredDrivers.length === 0 ? (
                  <p className="px-3 py-2.5 text-sm text-muted-foreground">Eşleşme yok</p>
                ) : (
                  filteredDrivers.map((n) => {
                    const active = namesMatch(n, driverName);
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setDriverName(n);
                          setDriverQuery('');
                          setListTab('driver');
                        }}
                        className={cn(
                          'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition',
                          active
                            ? 'bg-brand/30 font-semibold text-foreground'
                            : 'font-medium text-foreground hover:bg-white'
                        )}
                      >
                        <span className="truncate">{n}</span>
                        {active ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-deep" />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-foreground">Gün</p>
                <input
                  type="date"
                  className="rounded-lg border border-border bg-white px-2.5 py-1 text-xs text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                  value={shiftDate}
                  onChange={(e) => setShiftDate(e.target.value)}
                  required
                />
              </div>
              <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-hide">
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1;
                  const iso = toIsoDate(activeYear, activeMonth, day);
                  const weekday = new Date(`${iso}T12:00:00`).getDay();
                  const active = shiftDate === iso;
                  const hasShift =
                    Boolean(driverName) &&
                    rawEntries.some(
                      (e) => e.shiftDate === iso && namesMatch(e.driverName, driverName)
                    );
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => {
                        setShiftDate(iso);
                        setListTab(driverName ? 'driver' : 'day');
                      }}
                      className={cn(
                        'relative flex min-w-[2.85rem] flex-col items-center rounded-xl px-2 py-2 text-center transition',
                        active
                          ? 'bg-brand text-foreground shadow-sm ring-1 ring-brand-deep/25'
                          : 'bg-white text-foreground ring-1 ring-border/70 hover:bg-muted/60'
                      )}
                    >
                      <span
                        className={cn(
                          'text-[10px] font-semibold',
                          active ? 'text-foreground/70' : 'text-muted-foreground'
                        )}
                      >
                        {DAY_NAMES_TR[weekday]}
                      </span>
                      <span className="text-sm font-bold">{day}</span>
                      {hasShift ? (
                        <span
                          className={cn(
                            'mt-1 h-1.5 w-1.5 rounded-full',
                            active ? 'bg-foreground/70' : 'bg-shift8'
                          )}
                        />
                      ) : (
                        <span className="mt-1 h-1.5 w-1.5" />
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">{formatDateTr(shiftDate)}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-sm font-semibold text-foreground">Süre</p>
                <div className="flex gap-2">
                  {([8, 4] as ShiftDuration[]).map((h) => {
                    const active = durationHours === h;
                    const is8 = h === 8;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setDurationHours(h)}
                        className={cn(
                          'flex-1 rounded-xl py-2.5 text-sm font-semibold transition ring-1',
                          active
                            ? is8
                              ? 'bg-shift8-light text-shift8-dark ring-shift8/35'
                              : 'bg-shift4-light text-shift4-dark ring-shift4/35'
                            : 'bg-white text-muted-foreground ring-border hover:bg-muted/50'
                        )}
                      >
                        {h}s · {formatEarningsTl(h * HOURLY_EARNINGS_TL)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-sm font-semibold text-foreground">Slot</p>
                <div className="flex flex-wrap gap-2">
                  {slotOptions.map((s) => {
                    const active = slot === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSlot(s)}
                        className={cn(
                          'min-w-[3.25rem] rounded-xl px-3 py-2.5 text-sm font-semibold transition ring-1',
                          active
                            ? 'bg-brand/35 text-foreground ring-brand-deep/30'
                            : 'bg-white text-muted-foreground ring-border hover:bg-muted/50'
                        )}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {earningsImpact && driverName ? (
              <div className="rounded-xl bg-shift8-light/70 px-3.5 py-3 ring-1 ring-shift8/20">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-shift8-dark">
                    <Wallet className="h-3.5 w-3.5" />
                    {earningsImpact.shifts} vardiya · {earningsImpact.hours}s ·{' '}
                    {formatEarningsTl(earningsImpact.earnings)}
                  </span>
                  {earningsImpact.rank != null ? (
                    <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                      <Trophy className="h-3.5 w-3.5" />#{earningsImpact.rank}
                    </span>
                  ) : (
                    <span className="font-medium text-muted-foreground">Sıralamada yok</span>
                  )}
                  <span className="font-semibold text-foreground">
                    Bu kayıt ≈ {earningsImpact.draftExtra >= 0 ? '+' : ''}
                    {formatEarningsTl(earningsImpact.draftExtra)}
                  </span>
                </div>
              </div>
            ) : null}

            {error ? (
              <p className="rounded-xl bg-shiftBStar-light px-3 py-2 text-sm font-semibold text-danger">
                {error}
              </p>
            ) : null}
            {message ? (
              <p className="rounded-xl bg-shift8-light px-3 py-2 text-sm font-semibold text-shift8-dark">
                {message}
              </p>
            ) : null}

            <button type="submit" disabled={saving || !driverName} className="btn-primary w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />}
              {existingSameDay ? 'Güncelle' : 'Ekle'}
            </button>
          </form>
        </section>

        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 px-5 py-3 sm:px-7">
            <div className="flex rounded-xl bg-muted p-1">
              <button
                type="button"
                onClick={() => setListTab('driver')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                  listTab === 'driver'
                    ? 'bg-white text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                Seçili sürücü
              </button>
              <button
                type="button"
                onClick={() => setListTab('day')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                  listTab === 'day'
                    ? 'bg-white text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                Seçili gün
              </button>
            </div>
            <button
              type="button"
              onClick={() => void load()}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              Yenile
            </button>
          </div>

          <div className="px-5 py-4 sm:px-7">
            <h2 className="mb-3 text-sm font-bold text-foreground">
              {listTab === 'day'
                ? `${formatDateTr(shiftDate)} · günün vardiyaları`
                : driverName
                  ? `${driverName} · ayın vardiyaları`
                  : 'Sürücü seç'}
            </h2>

            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : listTab === 'driver' && !driverName ? (
              <p className="text-sm text-muted-foreground">Önce sürücü seç.</p>
            ) : listRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">Kayıt yok.</p>
            ) : (
              <ul className="space-y-2">
                {listRows.map((row) => {
                  const onSelectedDay = row.shiftDate === shiftDate;
                  const is8 = row.durationHours === 8;
                  return (
                    <li
                      key={row.id}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm ring-1',
                        onSelectedDay
                          ? is8
                            ? 'bg-shift8-light/80 ring-shift8/25'
                            : 'bg-shift4-light/80 ring-shift4/25'
                          : 'bg-white ring-border/60'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {listTab === 'day' ? row.driverName : formatDateTr(row.shiftDate)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {row.slotLabel ?? `${row.durationHours}s`} · {formatTime(row.startTime)}–
                          {formatTime(row.endTime)} ·{' '}
                          {formatEarningsTl(row.durationHours * HOURLY_EARNINGS_TL)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDelete(row.id)}
                        disabled={deletingId === row.id}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-danger hover:bg-shiftBStar-light disabled:opacity-50"
                        aria-label="Sil"
                      >
                        {deletingId === row.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <Link href="/cizelge" className="btn-secondary text-xs">
            <CalendarDays className="h-3.5 w-3.5" />
            Çizelgeye git
          </Link>
          <Link href="/degisim" className="btn-secondary text-xs">
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Değişime git
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
