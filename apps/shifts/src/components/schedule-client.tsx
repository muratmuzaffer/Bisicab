'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  Clock,
  Download,
  FileText,
  LayoutGrid,
  List,
  Search,
  Sparkles,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { GoogleShiftLinks } from '@/components/google-shift-links';
import { useDriverIdentity } from '@/components/driver-identity';
import { DriverAvatar, avatarForName } from '@/components/driver-avatar';
import { MonthNavigator } from '@/components/month-navigator';
import { ProfileSheet } from '@/components/profile-sheet';
import { useDriverAvatars } from '@/hooks/use-driver-avatars';
import { useAllTimeEarnings } from '@/hooks/use-all-time-earnings';
import { calendarFeedLinks } from '@/lib/shift-calendar';
import {
  computeEarningsRanking,
  doublePayDatesLabel,
  EARNINGS_STATS_FROM_LABEL,
  formatEarningsTl,
  HOURLY_EARNINGS_TL,
} from '@/lib/earnings';
import { isMarketHiddenForUser } from '@/lib/user-restrictions';
import type { ScheduleData, ShiftScheduleEntry, ViewMode } from '@/lib/types';
import {
  getShiftVisualKind,
  shiftAccentHex,
  shiftKindLabel,
  shiftKindShortLabel,
  SHIFT_KIND_ORDER,
  type ShiftVisualKind,
} from '@/lib/shift-styles';
import {
  cn,
  DAY_NAMES_TR,
  durationDescription,
  durationLabel,
  formatDateTr,
  formatMonthYear,
  formatTime,
  getDaysInMonth,
  isToday,
  mondayFirstIndex,
  namesMatch,
  toIsoDate,
  todayIsoDateLocal,
  WEEK_DAYS_TR_MONDAY_FIRST,
} from '@/lib/utils';

interface ScheduleClientProps {
  initialData: ScheduleData | null;
  availableMonths: Array<{ year: number; month: number }>;
  initialYear: number;
  initialMonth: number;
}

export function ScheduleClient({
  initialData,
  availableMonths,
  initialYear,
  initialMonth,
}: ScheduleClientProps) {
  const { name: myName, avatarUrl: myAvatarUrl, setAvatarUrl, logout } = useDriverIdentity();
  const { avatars, setAvatarForName } = useDriverAvatars();
  const { myRow: myLifetimeStats } = useAllTimeEarnings(myName);
  const hideMarket = isMarketHiddenForUser(myName);
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ViewMode>('calendar');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const userPickedDate = useRef(false);
  const selectedMonthKey = useRef(`${initialYear}-${initialMonth}`);

  const lastLoadedAt = useRef(Date.now());
  const currentMonth = useRef({ year: initialYear, month: initialMonth });

  const loadMonth = useCallback(async (y: number, m: number, opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    try {
      const res = await fetch(`/api/schedule?year=${y}&month=${m}`, { cache: 'no-store' });
      const json = await res.json();
      setData(json.data);
      setYear(y);
      setMonth(m);
      currentMonth.current = { year: y, month: m };
      lastLoadedAt.current = Date.now();
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, []);

  // Sayfa sunucuda taze üretiliyor; yalnızca uzun süre arka planda kalınca sessizce yenile
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastLoadedAt.current < 60_000) return;
      const { year: y, month: m } = currentMonth.current;
      void loadMonth(y, m, { silent: true });
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [loadMonth]);

  const navigateMonth = (delta: number) => {
    let newMonth = month + delta;
    let newYear = year;
    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }
    loadMonth(newYear, newMonth);
  };

  const driverNames = useMemo(() => {
    if (!data) return [];
    const names = new Set(data.entries.map((e) => e.driverName));
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [data]);

  const suggestions = useMemo(() => {
    if (!search.trim()) return driverNames;
    const q = search.toLowerCase();
    return driverNames.filter((n) => n.toLowerCase().includes(q));
  }, [search, driverNames]);

  /** Arama doluysa o sürücü; yoksa girişte seçilen isim. */
  const activeName = search.trim() || myName;
  const isLookingUpOther = Boolean(search.trim()) && !namesMatch(search, myName);

  const myShifts = useMemo(() => {
    if (!data || !activeName) return [];
    return data.entries
      .filter((e) => namesMatch(e.driverName, activeName))
      .sort((a, b) => a.shiftDate.localeCompare(b.shiftDate));
  }, [data, activeName]);

  const myHours = useMemo(
    () => myShifts.reduce((sum, shift) => sum + (shift.durationHours === 4 ? 4 : 8), 0),
    [myShifts]
  );

  const stats = useMemo(() => {
    if (!data) return null;
    const shifts4 = data.entries.filter((e) => e.durationHours === 4).length;
    const shifts8 = data.entries.filter((e) => e.durationHours === 8).length;
    return {
      drivers: driverNames.length,
      total: data.entries.length,
      shifts4,
      shifts8,
      mine: myShifts.length,
      myHours,
    };
  }, [data, driverNames.length, myShifts.length, myHours]);

  /** Kazanç sıralaması: yalnızca seçili ay (ör. Kasım). */
  const earningsRanking = useMemo(
    () => (data ? computeEarningsRanking(data.entries) : []),
    [data]
  );

  const myMonthRank = useMemo(() => {
    if (!myName.trim()) return null;
    const index = earningsRanking.findIndex((row) => namesMatch(row.driverName, myName));
    if (index < 0) return null;
    return { rank: index + 1, row: earningsRanking[index]! };
  }, [earningsRanking, myName]);

  useEffect(() => {
    const open = () => setProfileOpen(true);
    window.addEventListener('bisicab-open-profile', open);
    return () => window.removeEventListener('bisicab-open-profile', open);
  }, []);

  const resolvedMyAvatar = myAvatarUrl ?? avatarForName(avatars, myName);
  const needsPhoto = Boolean(myName) && !resolvedMyAvatar;

  const pickLookupName = (name: string) => {
    setSearch(name);
    setShowSuggestions(false);
  };

  const clearLookup = () => {
    setSearch('');
  };

  const entriesByDate = useMemo(() => {
    if (!data) return new Map<string, ShiftScheduleEntry[]>();
    const map = new Map<string, ShiftScheduleEntry[]>();
    data.entries.forEach((e) => {
      const list = map.get(e.shiftDate) ?? [];
      list.push(e);
      map.set(e.shiftDate, list);
    });
    return map;
  }, [data]);

  const daysInMonth = getDaysInMonth(year, month);
  const firstDow = mondayFirstIndex(new Date(year, month - 1, 1).getDay());
  const calendarCells = useMemo(() => {
    const cells: Array<{ day: number | null; date: string | null }> = [];
    for (let i = 0; i < firstDow; i++) cells.push({ day: null, date: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, date: toIsoDate(year, month, d) });
    }
    return cells;
  }, [daysInMonth, firstDow, month, year]);

  const myShiftDates = useMemo(() => myShifts.map((s) => s.shiftDate), [myShifts]);

  useEffect(() => {
    const key = `${year}-${month}`;
    if (selectedMonthKey.current !== key) {
      selectedMonthKey.current = key;
      userPickedDate.current = false;
    }
    if (userPickedDate.current) return;

    const today = todayIsoDateLocal();
    const todayInMonth = today.startsWith(`${year}-${String(month).padStart(2, '0')}-`);
    if (todayInMonth && (entriesByDate.get(today)?.length ?? 0) > 0) {
      setSelectedDate(today);
      return;
    }
    if (activeName && myShiftDates.length > 0) {
      setSelectedDate(myShiftDates[0]!);
      return;
    }
    const firstWithShifts = calendarCells.find(
      (cell) => cell.date && (entriesByDate.get(cell.date)?.length ?? 0) > 0
    );
    setSelectedDate(firstWithShifts?.date ?? null);
  }, [activeName, calendarCells, entriesByDate, month, myShiftDates, year]);

  const selectCalendarDate = (date: string) => {
    userPickedDate.current = true;
    setSelectedDate(date);
  };

  /** Slot saatleri aydan aya değişebildiği için gösterge, ayın kendi kayıtlarından okunur. */
  const slotTimes = (slot: string) => {
    const e = data?.entries.find((x) => x.slotLabel?.split(' ')[0] === slot && x.startTime && x.endTime);
    return e ? `${e.startTime}–${e.endTime}` : null;
  };

  const monthNav = (
    <MonthNavigator
      label={formatMonthYear(year, month)}
      onPrev={() => navigateMonth(-1)}
      onNext={() => navigateMonth(1)}
    />
  );

  return (
    <AppShell
      title={
        <>
          <span className="border-b-2 border-brand">Bisi</span>Cab Vardiya
        </>
      }
      subtitle="Sürücü mesai çizelgesi"
      actions={monthNav}
    >
      {/* Hero + profil özeti */}
      <section className="mb-6 sm:mb-8">
        <div className="card">
          <div className="relative overflow-visible border-b border-border/70 bg-white px-5 py-5 sm:px-8 sm:py-10">
            {myName && (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className={cn(
                  'mb-5 flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition sm:mb-6',
                  needsPhoto
                    ? 'border-brand/50 bg-brand/10 hover:bg-brand/15'
                    : 'border-border/70 bg-canvas/40 hover:border-brand/40 hover:bg-brand/5'
                )}
              >
                <div className="relative shrink-0">
                  <DriverAvatar name={myName} avatarUrl={resolvedMyAvatar} size="lg" />
                  {needsPhoto && (
                    <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-brand-dark shadow-sm">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold">{myName}</p>
                  {myLifetimeStats ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {EARNINGS_STATS_FROM_LABEL} · {myLifetimeStats.row.shiftCount} vardiya ·{' '}
                      {formatEarningsTl(myLifetimeStats.row.earnings)}
                      {needsPhoto ? ' · fotoğraf ekle' : ''}
                    </p>
                  ) : needsPhoto ? (
                    <p className="mt-0.5 text-xs font-semibold text-brand-dark">
                      Fotoğrafını ekle — sıralamada öne çık
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Profilini aç · Temmuz dahil toplam istatistiklerini gör
                    </p>
                  )}
                </div>
                <span className="shrink-0 rounded-full bg-brand/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-dark">
                  {needsPhoto ? 'Foto ekle' : 'Profil'}
                </span>
              </button>
            )}

            <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-md">
                <div className="zara-eyebrow mb-4 hidden items-center gap-2 sm:inline-flex">
                  <Sparkles className="h-3 w-3" strokeWidth={1.5} />
                  Kişisel görünüm
                </div>
                <h2 className="text-xl font-normal uppercase tracking-zara sm:text-2xl">
                  {myName ? (
                    <>
                      Merhaba {myName},
                      <br />
                      <span className="text-muted-foreground">vardiyaların burada</span>
                    </>
                  ) : (
                    <>
                      Vardiya çizelgesi
                      <br />
                      <span className="text-muted-foreground">günleriniz vurgulanır</span>
                    </>
                  )}
                </h2>
                <p className="mt-2 hidden text-sm text-muted-foreground sm:block">
                  Takvimde sizin günleriniz vurgulanır. İsterseniz başka bir sürücüyü de arayabilirsiniz.
                </p>
              </div>

              <div className="relative z-20 w-full lg:max-w-md">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="name-search"
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                  placeholder="Başka sürücü ara…"
                  className="input-field pl-12 pr-12 shadow-inset"
                  autoComplete="off"
                />
                {search && (
                  <button
                    type="button"
                    onClick={clearLookup}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted-foreground hover:bg-muted"
                    aria-label="Temizle"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}

                {showSuggestions && suggestions.length > 0 && (
                  <ul className="absolute left-0 right-0 top-full z-[100] mt-2 max-h-64 overflow-y-auto rounded-xl border border-border bg-white py-1 shadow-elevated">
                    {suggestions.map((name) => (
                      <li key={name}>
                        <button
                          type="button"
                          onMouseDown={() => pickLookupName(name)}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-muted"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/15 text-xs font-bold text-brand-dark">
                            {name.charAt(0)}
                          </span>
                          <span className="font-medium">{name}</span>
                          {myName && namesMatch(name, myName) && (
                            <span className="ml-auto rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-brand-dark">
                              Sen
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Legend + stats */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-8 sm:py-4">
            <div className="hidden flex-wrap gap-3 sm:flex">
              <LegendChip kind="standard8" label={`B1 · ${slotTimes('B1') ?? '12:30–20:30'}`} />
              <LegendChip kind="standard4" label={`F1 · ${slotTimes('F1') ?? '16:30–20:30'}`} />
              <LegendChip kind="slotS" label="S · 08:00–16:00" />
              <LegendChip kind="slotD" label="D · 09:30–17:30" />
              <LegendChip kind="slotB" label="B · 12:00–16:00" />
              <LegendChip kind="slotO" label="O · 13:30–17:30" />
              <LegendChip kind="slotSStar" label="S* · Bayram" />
              <LegendChip kind="slotBStar" label="B* · Bayram" />
            </div>
            {stats && (
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="stat-pill">
                  <Users className="h-3.5 w-3.5" />
                  {stats.drivers} sürücü
                </span>
                <span className="stat-pill">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {stats.total} vardiya
                </span>
                {activeName && stats.mine > 0 && (
                  <span className="stat-pill bg-brand/15 text-brand-dark">
                    <User className="h-3.5 w-3.5" />
                    {stats.mine} vardiya · {stats.myHours} saat
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {loading && (
        <div className="mb-4 flex items-center gap-3 text-sm text-muted-foreground">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          Çizelge yükleniyor…
        </div>
      )}

      {!data && !loading && (
        <div className="card p-12 text-center animate-fade-in">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
            <CalendarDays className="h-8 w-8 text-muted-foreground/50" />
          </div>
          <h2 className="text-xl font-bold">{formatMonthYear(year, month)} için çizelge yok</h2>
          <p className="mx-auto mt-2 max-w-sm text-muted-foreground">
            Bu ayın vardiya çizelgesi henüz yayınlanmadı. Başka bir ay seçebilirsiniz.
          </p>
          {availableMonths.length > 0 && (
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {availableMonths.map(({ year: y, month: m }) => (
                <button
                  key={`${y}-${m}`}
                  type="button"
                  onClick={() => loadMonth(y, m)}
                  className="btn-primary"
                >
                  {formatMonthYear(y, m)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* View switcher */}
          <div className="flex gap-1 rounded-2xl bg-white p-1.5 shadow-card">
            {([
              { id: 'calendar' as const, label: 'Takvim', icon: LayoutGrid },
              { id: 'list' as const, label: 'Liste', icon: List },
              ...(data.month.pdfUrl
                ? [{ id: 'pdf' as const, label: 'PDF', icon: FileText }]
                : []),
            ]).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                className={cn(
                  'flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition',
                  view === id
                    ? 'bg-brand-dark text-brand shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          {view === 'calendar' && (
            <CalendarView
              cells={calendarCells}
              entriesByDate={entriesByDate}
              activeName={activeName}
              selectedDate={selectedDate}
              onSelectDate={selectCalendarDate}
            />
          )}

          {view === 'list' && (
            <ListView entries={data.entries} activeName={activeName} />
          )}

          {view === 'pdf' && data.month.pdfUrl && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <p className="text-sm font-semibold">Orijinal PDF</p>
                <a
                  href={data.month.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-shift4-dark hover:underline"
                >
                  Yeni sekmede aç →
                </a>
              </div>
              <iframe
                src={data.month.pdfUrl}
                title="Vardiya PDF"
                className="h-[75vh] w-full bg-muted"
              />
            </div>
          )}

          {/* My shifts */}
          {activeName && (
            <section>
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">
                    {isLookingUpOther ? 'Vardiyaları' : 'Sizin vardiyalarınız'}
                  </h2>
                  <p className="text-sm text-muted-foreground">{activeName}</p>
                </div>
                {myShifts.length > 0 && (
                  <span className="rounded-full bg-brand/15 px-3 py-1 text-sm font-bold text-brand-dark">
                    {myShifts.length} vardiya · {myHours} saat
                  </span>
                )}
              </div>

              {myShifts.length > 0 ? (
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">
                  {myShifts.map((shift) => (
                    <div key={shift.id} className="min-w-[240px] sm:min-w-0">
                      <ShiftCard shift={shift} highlighted />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="card border-dashed p-6 text-center text-sm text-muted-foreground">
                  Bu ay için kayıtlı vardiya bulunamadı. Adınızı veya ayı kontrol edin.
                </div>
              )}

              {!isLookingUpOther && myName && myShifts.length > 0 && (
                <AddToCalendar shifts={myShifts} />
              )}
            </section>
          )}
        </div>
      )}

      {!loading && data && earningsRanking.length > 0 && (
        <section className="animate-slide-up mt-8">
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/70 bg-white px-5 py-6 sm:px-8">
              <div>
                <div className="zara-eyebrow mb-3 inline-flex items-center gap-2">
                  <Trophy className="h-3 w-3" strokeWidth={1.5} />
                  Kazanç sıralaması
                </div>
                <h2 className="text-lg font-normal uppercase tracking-zara sm:text-xl">
                  Kim ne kadar kazanır?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Saatlik {formatEarningsTl(HOURLY_EARNINGS_TL)} × bu ayın vardiyaları
                  {hideMarket
                    ? ' (Değişimler uygulanmış)'
                    : ' (Değişim ve Pazar satışları uygulanmış)'}
                  {doublePayDatesLabel()
                    ? ` · ${doublePayDatesLabel()} resmi tatil: çift mesai (8s → 5.600 ₺)`
                    : ''}{' '}
                  · {formatMonthYear(year, month)} · en çoktan aza
                </p>
              </div>
              {myMonthRank && (
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className={cn(
                    'border px-4 py-3 text-left text-sm transition',
                    needsPhoto
                      ? 'border-brand/50 bg-brand/10 hover:bg-brand/15'
                      : 'border-border bg-white hover:border-brand/40'
                  )}
                >
                  <p className="zara-eyebrow">
                    {needsPhoto ? 'Fotoğrafını ekle' : `Bu ay · ${formatMonthYear(year, month)}`}
                  </p>
                  <p className="mt-1 text-base font-medium text-foreground">
                    #{myMonthRank.rank} · {formatEarningsTl(myMonthRank.row.earnings)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {myMonthRank.row.totalHours} saat · {myMonthRank.row.dayCount} gün ·{' '}
                    {myMonthRank.row.shiftCount} vardiya
                  </p>
                </button>
              )}
            </div>

            <ol className="divide-y divide-border/60">
              {earningsRanking.map((row, index) => {
                const isMe = Boolean(myName.trim()) && namesMatch(row.driverName, myName);
                const rowAvatar = isMe
                  ? resolvedMyAvatar
                  : avatarForName(avatars, row.driverName);
                const rowNeedsPhoto = isMe && needsPhoto;
                return (
                  <li
                    key={row.driverName}
                    className={cn(
                      'flex items-center gap-3 px-5 py-3.5 sm:px-8',
                      isMe && 'bg-brand/10'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black',
                        index === 0 && 'bg-brand text-brand-dark',
                        index === 1 && 'bg-shift8-light text-shift8-dark',
                        index === 2 && 'bg-shift4-light text-shift4-dark',
                        index > 2 && 'bg-canvas text-muted-foreground'
                      )}
                    >
                      {index + 1}
                    </span>
                    {isMe ? (
                      <button
                        type="button"
                        onClick={() => setProfileOpen(true)}
                        className="relative shrink-0 rounded-full ring-offset-2 transition hover:ring-2 hover:ring-brand"
                        aria-label={rowNeedsPhoto ? 'Profil fotoğrafı ekle' : 'Profili aç'}
                      >
                        <DriverAvatar name={row.driverName} avatarUrl={rowAvatar} size="md" />
                        {rowNeedsPhoto && (
                          <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-brand-dark">
                            <Sparkles className="h-3 w-3" />
                          </span>
                        )}
                      </button>
                    ) : (
                      <DriverAvatar name={row.driverName} avatarUrl={rowAvatar} size="md" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">
                        {row.driverName}
                        {isMe && (
                          <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-brand-dark">
                            Sen
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {row.totalHours} saat · {row.dayCount} gün · {row.shiftCount} vardiya
                        {row.shifts8 > 0 ? ` · ${row.shifts8}×8s` : ''}
                        {row.shifts4 > 0 ? ` · ${row.shifts4}×4s` : ''}
                        {row.doublePayHours > 0
                          ? ` · ${row.doublePayHours}s çift mesai`
                          : ''}
                        {rowNeedsPhoto ? ' · fotoğrafını ekle' : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-black tracking-tight sm:text-lg">
                        {formatEarningsTl(row.earnings)}
                      </p>
                      <p className="text-[11px] font-semibold text-muted-foreground">
                        {formatEarningsTl(HOURLY_EARNINGS_TL)}/saat
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      <ProfileSheet
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        driverName={myName}
        avatarUrl={resolvedMyAvatar}
        stats={myLifetimeStats?.row ?? null}
        asOfLabel={EARNINGS_STATS_FROM_LABEL}
        canUpload
        onAvatarUpdated={(url) => {
          setAvatarUrl(url);
          setAvatarForName(myName, url);
        }}
        onLogout={() => {
          setProfileOpen(false);
          void logout();
        }}
      />
    </AppShell>
  );
}

function AddToCalendar({ shifts }: { shifts: ShiftScheduleEntry[] }) {
  const [links, setLinks] = useState<ReturnType<typeof calendarFeedLinks> | null>(null);
  const [platform, setPlatform] = useState<'ios' | 'android' | 'other'>('other');

  useEffect(() => {
    void fetch('/api/calendar', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => json && setLinks(calendarFeedLinks(window.location.origin, json.path)))
      .catch(() => undefined);
    const ua = navigator.userAgent;
    const isIos =
      /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    setPlatform(isIos ? 'ios' : /Android/i.test(ua) ? 'android' : 'other');
  }, []);

  const google = (
    <a
      key="google"
      href={links?.google}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(platform === 'android' ? 'btn-primary' : 'btn-ghost', 'flex-1 gap-2 py-3.5')}
    >
      <CalendarPlus className="h-4 w-4" strokeWidth={1.5} />
      Google Takvim’e ekle
    </a>
  );
  const apple = (
    <a
      key="apple"
      href={links?.apple}
      className={cn(platform === 'ios' ? 'btn-primary' : 'btn-ghost', 'flex-1 gap-2 py-3.5')}
    >
      <CalendarPlus className="h-4 w-4" strokeWidth={1.5} />
      Apple Takvim’e ekle
    </a>
  );

  return (
    <div className="mt-4 border border-border bg-white p-4 sm:p-5">
      <p className="zara-eyebrow">Takvime ekle</p>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Vardiyaların telefon takvimine eklenir, her vardiyadan 1 saat önce hatırlatılır. Çizelge
        değişirse takvimin de kendiliğinden güncellenir.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        {platform === 'ios' ? [apple, google] : [google, apple]}
        <a href={links?.download} className="btn-ghost gap-2 py-3.5 sm:flex-none">
          <Download className="h-4 w-4" strokeWidth={1.5} />
          .ics indir
        </a>
      </div>
      <GoogleShiftLinks shifts={shifts} />
    </div>
  );
}

function legendClasses(kind: ShiftVisualKind): string {
  switch (kind) {
    case 'standard4':
      return 'bg-shift4-muted text-shift4-dark';
    case 'standard8':
      return 'bg-shift8-muted text-shift8-dark';
    case 'slotS':
      return 'bg-shiftS-muted text-shiftS-dark';
    case 'slotD':
      return 'bg-shiftD-muted text-shiftD-dark';
    case 'slotB':
      return 'bg-shiftB-muted text-shiftB-dark';
    case 'slotO':
      return 'bg-shiftO-muted text-shiftO-dark';
    case 'slotSStar':
      return 'bg-shiftSStar-muted text-shiftSStar-dark';
    case 'slotBStar':
      return 'bg-shiftBStar-muted text-shiftBStar-dark';
  }
}

function accentClasses(kind: ShiftVisualKind): string {
  switch (kind) {
    case 'standard4':
      return 'bg-shift4';
    case 'standard8':
      return 'bg-shift8';
    case 'slotS':
      return 'bg-shiftS';
    case 'slotD':
      return 'bg-shiftD';
    case 'slotB':
      return 'bg-shiftB';
    case 'slotO':
      return 'bg-shiftO';
    case 'slotSStar':
      return 'bg-shiftSStar';
    case 'slotBStar':
      return 'bg-shiftBStar';
  }
}

function surfaceClasses(kind: ShiftVisualKind, highlighted = false): string {
  switch (kind) {
    case 'standard4':
      return highlighted ? 'border-shift4-muted bg-shift4-light/70' : 'border-shift4-muted/60 bg-shift4-light/40';
    case 'standard8':
      return highlighted ? 'border-shift8-muted bg-shift8-light/70' : 'border-shift8-muted/60 bg-shift8-light/40';
    case 'slotS':
      return highlighted ? 'border-shiftS-muted bg-shiftS-light/80' : 'border-shiftS-muted/60 bg-shiftS-light/50';
    case 'slotD':
      return highlighted ? 'border-shiftD-muted bg-shiftD-light/80' : 'border-shiftD-muted/60 bg-shiftD-light/50';
    case 'slotB':
      return highlighted ? 'border-shiftB-muted bg-shiftB-light/80' : 'border-shiftB-muted/60 bg-shiftB-light/50';
    case 'slotO':
      return highlighted ? 'border-shiftO-muted bg-shiftO-light/80' : 'border-shiftO-muted/60 bg-shiftO-light/50';
    case 'slotSStar':
      return highlighted ? 'border-shiftSStar-muted bg-shiftSStar-light/80' : 'border-shiftSStar-muted/60 bg-shiftSStar-light/50';
    case 'slotBStar':
      return highlighted ? 'border-shiftBStar-muted bg-shiftBStar-light/80' : 'border-shiftBStar-muted/60 bg-shiftBStar-light/50';
  }
}

function LegendChip({ kind, label }: { kind: ShiftVisualKind; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
      <span
        className={cn(
          'inline-flex h-7 min-w-[2rem] items-center justify-center rounded-lg px-2 text-[11px] font-bold',
          legendClasses(kind)
        )}
      >
        {shiftKindShortLabel(kind)}
      </span>
      {label}
    </span>
  );
}

function ShiftBadge({
  entry,
  size = 'sm',
}: {
  entry: Pick<ShiftScheduleEntry, 'durationHours' | 'slotLabel'>;
  size?: 'sm' | 'md';
}) {
  const kind = getShiftVisualKind(entry.slotLabel, entry.durationHours);
  const slotCode = entry.slotLabel?.split(' ')[0] ?? durationLabel(entry.durationHours);

  return (
    <span
      className={cn(
        'inline-flex items-center font-bold',
        size === 'md' ? 'rounded-lg px-2.5 py-1 text-xs' : 'rounded-md px-2 py-0.5 text-[10px]',
        legendClasses(kind)
      )}
      title={entry.slotLabel ?? shiftKindLabel(kind)}
    >
      {slotCode}
    </span>
  );
}

function ShiftCard({
  shift,
  highlighted = false,
}: {
  shift: ShiftScheduleEntry;
  highlighted?: boolean;
}) {
  const today = isToday(shift.shiftDate);
  const kind = getShiftVisualKind(shift.slotLabel, shift.durationHours);

  return (
    <article
      className={cn(
        'card relative overflow-hidden p-5 transition hover:shadow-elevated',
        highlighted && 'border-brand/30 ring-1 ring-brand/20',
        today && 'ring-2 ring-brand/40',
        surfaceClasses(kind, highlighted)
      )}
    >
      <div className={cn('absolute left-0 top-0 h-full w-1', accentClasses(kind))} />
      <div className="flex items-start justify-between gap-3 pl-2">
        <div>
          <p className="text-lg font-bold leading-tight">{formatDateTr(shift.shiftDate)}</p>
          {!highlighted && (
            <p className="mt-1 text-sm text-muted-foreground">{shift.driverName}</p>
          )}
          {shift.slotLabel && (
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">{shift.slotLabel}</p>
          )}
        </div>
        <ShiftBadge entry={shift} size="md" />
      </div>
      {(shift.startTime || shift.endTime) && (
        <p className="mt-3 flex items-center gap-2 pl-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4 shrink-0" />
          <span className="font-medium text-foreground">
            {formatTime(shift.startTime)}
            {shift.endTime && ` – ${formatTime(shift.endTime)}`}
          </span>
          <span className="text-xs">({durationDescription(shift.durationHours)})</span>
        </p>
      )}
      {today && (
        <span className="mt-3 ml-2 inline-flex items-center rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-dark">
          Bugün
        </span>
      )}
    </article>
  );
}

function CalendarView({
  cells,
  entriesByDate,
  activeName,
  selectedDate,
  onSelectDate,
}: {
  cells: Array<{ day: number | null; date: string | null }>;
  entriesByDate: Map<string, ShiftScheduleEntry[]>;
  activeName: string;
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
}) {
  const selectedEntries = selectedDate ? entriesByDate.get(selectedDate) ?? [] : [];
  const selectedDayNum = selectedDate
    ? parseInt(selectedDate.split('-')[2]!, 10)
    : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:items-start">
      {/* Month grid */}
      <div className="card overflow-hidden p-3 sm:p-4">
        <div className="mb-3 grid grid-cols-7 gap-1">
          {WEEK_DAYS_TR_MONDAY_FIRST.map((d, i) => (
            <div
              key={d.short}
              className={cn(
                'px-0.5 py-1 text-center text-[8px] font-medium uppercase leading-tight tracking-wide sm:text-[10px]',
                i === 6 ? 'text-shift4-dark/70' : i === 5 ? 'text-shift8-dark/70' : 'text-muted-foreground'
              )}
            >
              {d.calendar}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {cells.map((cell, idx) => {
            if (!cell.day || !cell.date) {
              return <div key={`empty-${idx}`} className="aspect-square" aria-hidden />;
            }

            const date = cell.date;
            const entries = entriesByDate.get(date) ?? [];
            const today = isToday(date);
            const isSelected = selectedDate === date;
            const hasMine = activeName && entries.some((e) => namesMatch(e.driverName, activeName));
            const kindCounts = entries.reduce(
              (acc, e) => {
                const k = getShiftVisualKind(e.slotLabel, e.durationHours);
                acc[k] = (acc[k] ?? 0) + 1;
                return acc;
              },
              {} as Partial<Record<ShiftVisualKind, number>>
            );
            const dotKinds = SHIFT_KIND_ORDER.filter((k) => (kindCounts[k] ?? 0) > 0);
            const dow = new Date(date + 'T12:00:00').getDay();
            const isWeekend = dow === 0 || dow === 6;

            return (
              <button
                key={date}
                type="button"
                onClick={() => onSelectDate(date)}
                className={cn(
                  'relative flex aspect-square flex-col items-center justify-start rounded-xl p-1 transition sm:rounded-2xl sm:p-1.5',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                  entries.length === 0
                    ? 'bg-canvas/80 hover:bg-muted/60'
                    : 'bg-white hover:bg-muted/30 shadow-sm',
                  isWeekend && entries.length > 0 && 'bg-canvas/40',
                  isSelected && 'ring-2 ring-brand-dark ring-offset-1',
                  hasMine && !isSelected && 'bg-brand/10',
                  today && !isSelected && 'ring-1 ring-brand/40'
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold sm:h-7 sm:w-7 sm:text-sm',
                    today && 'bg-brand text-brand-dark',
                    isSelected && !today && 'bg-brand-dark text-brand',
                    !today && !isSelected && 'text-foreground'
                  )}
                >
                  {cell.day}
                </span>

                {entries.length > 0 && (
                  <div className="mt-auto flex w-full flex-col items-center gap-0.5 pb-0.5">
                    <div className="flex max-w-full flex-wrap items-center justify-center gap-0.5">
                      {dotKinds.map((k) => (
                        <span
                          key={k}
                          className={cn('h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2', accentClasses(k))}
                          title={`${kindCounts[k]}× ${shiftKindShortLabel(k)}`}
                        />
                      ))}
                      {hasMine && (
                        <span className="h-1.5 w-1.5 rounded-full bg-brand-dark sm:h-2 sm:w-2" title="Sizin vardiyanız" />
                      )}
                    </div>
                    <span className="hidden text-[9px] font-semibold text-muted-foreground sm:block">
                      {entries.length}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
          {SHIFT_KIND_ORDER.map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className={cn('h-2 w-2 rounded-full', accentClasses(k))} />
              {shiftKindShortLabel(k)}
              {k === 'standard8' && ' · B1'}
              {k === 'standard4' && ' · F1'}
              {k === 'slotS' && ' · 08:00–16:00'}
              {k === 'slotD' && ' · 09:30–17:30'}
              {k === 'slotB' && ' · 12:00–16:00'}
              {k === 'slotO' && ' · 13:30–17:30'}
              {k === 'slotSStar' && ' · Bayram'}
              {k === 'slotBStar' && ' · Bayram'}
            </span>
          ))}
          {activeName && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-dark" /> Sizin gününüz
            </span>
          )}
          <span className="ml-auto hidden sm:inline">Gün seçerek detayları görün</span>
        </div>
      </div>

      {/* Day detail panel */}
      <div className="card overflow-hidden lg:sticky lg:top-24">
        {selectedDate && selectedDayNum ? (
          <>
            <div
              className={cn(
                'border-b border-border/60 px-4 py-4 sm:px-5',
                isToday(selectedDate) ? 'bg-brand/10' : 'bg-muted/30'
              )}
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    'flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl',
                    isToday(selectedDate) ? 'bg-brand text-brand-dark shadow-glow' : 'bg-white shadow-sm'
                  )}
                >
                  <span className="text-2xl font-bold leading-none">{selectedDayNum}</span>
                  <span className="mt-0.5 text-[10px] font-bold uppercase">
                    {DAY_NAMES_TR[new Date(selectedDate + 'T12:00:00').getDay()]}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold leading-tight">{formatDateTr(selectedDate)}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{daySummary(selectedEntries)}</p>
                  {isToday(selectedDate) && (
                    <span className="mt-2 inline-block rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-brand-dark">
                      BUGÜN
                    </span>
                  )}
                </div>
              </div>
            </div>

            {selectedEntries.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                Bu tarihte kayıtlı vardiya bulunmuyor.
              </p>
            ) : (
              <div className="max-h-[420px] overflow-y-auto p-3 sm:p-4">
                <DayShiftGroups entries={selectedEntries} activeName={activeName} />
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <CalendarDays className="mb-3 h-10 w-10 text-muted-foreground/30" />
            <p className="font-medium">Bir gün seçin</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Takvimden bir güne dokunarak o günkü vardiyaları görün.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function daySummary(entries: ShiftScheduleEntry[]): string {
  if (entries.length === 0) return 'Bu gün vardiya yok';
  const kinds = entries.reduce(
    (acc, e) => {
      const k = getShiftVisualKind(e.slotLabel, e.durationHours);
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    },
    {} as Partial<Record<ShiftVisualKind, number>>
  );
  const parts: string[] = [`${entries.length} sürücü`];
  for (const k of SHIFT_KIND_ORDER) {
    const n = kinds[k];
    if (n) parts.push(`${n}×${shiftKindShortLabel(k)}`);
  }
  return parts.join(' · ');
}

function DayShiftGroups({
  entries,
  activeName,
}: {
  entries: ShiftScheduleEntry[];
  activeName: string;
}) {
  const sorted = [...entries].sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''));

  const groups = SHIFT_KIND_ORDER.map((kind) => ({ kind, entries: [] as ShiftScheduleEntry[] }));

  for (const entry of sorted) {
    const kind = getShiftVisualKind(entry.slotLabel, entry.durationHours);
    groups.find((g) => g.kind === kind)!.entries.push(entry);
  }

  const groupLabels: Record<ShiftVisualKind, string> = {
    slotSStar: 'S* · Bayram vardiyası',
    slotBStar: 'B* · Bayram vardiyası',
    slotS: 'S vardiyası · 08:00–16:00',
    slotD: 'D vardiyası · 09:30–17:30',
    slotB: 'B vardiyası · 12:00–16:00',
    slotO: 'O vardiyası · 13:30–17:30',
    standard8: 'B1 · 12:30–20:30',
    standard4: 'F1 · 16:30–20:30',
  };

  return (
    <div className="space-y-4">
      {groups
        .filter((g) => g.entries.length > 0)
        .map((g) => (
          <ShiftKindGroup
            key={g.kind}
            kind={g.kind}
            label={groupLabels[g.kind]}
            entries={g.entries}
            activeName={activeName}
          />
        ))}
    </div>
  );
}

function ShiftKindGroup({
  kind,
  label,
  entries,
  activeName,
}: {
  kind: ShiftVisualKind;
  label: string;
  entries: ShiftScheduleEntry[];
  activeName: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 px-1">
        <span className={cn('h-2 w-2 rounded-full', accentClasses(kind))} />
        <span className={cn('text-xs font-bold uppercase tracking-wide', legendClasses(kind).split(' ').slice(1).join(' '))}>
          {label}
        </span>
        <span className="text-xs text-muted-foreground">({entries.length})</span>
      </div>
      <ul className="space-y-2">
        {entries.map((e) => {
          const isMine = activeName && namesMatch(e.driverName, activeName);
          return (
            <li
              key={e.id}
              className={cn(
                'flex items-center gap-3 rounded-xl border border-l-[3px] px-3 py-2.5 transition',
                isMine ? 'border-brand/40 bg-brand/10 shadow-sm' : 'border-border/50 bg-white'
              )}
              style={{ borderLeftColor: shiftAccentHex(kind) }}
            >
              <span
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                  isMine ? 'bg-brand text-brand-dark' : legendClasses(kind)
                )}
              >
                {e.driverName.charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {e.driverName}
                  {isMine && <span className="ml-1.5 text-xs font-bold text-brand-dark">· Siz</span>}
                </p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {formatTime(e.startTime)}
                  {e.endTime && ` – ${formatTime(e.endTime)}`}
                  {e.slotLabel && <span className="ml-1 font-medium">· {e.slotLabel}</span>}
                </p>
              </div>
              <ShiftBadge entry={e} size="md" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ListView({
  entries,
  activeName,
}: {
  entries: ShiftScheduleEntry[];
  activeName: string;
}) {
  const grouped = useMemo(() => {
    const map = new Map<string, ShiftScheduleEntry[]>();
    entries.forEach((e) => {
      const list = map.get(e.shiftDate) ?? [];
      list.push(e);
      map.set(e.shiftDate, list);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [entries]);

  const filteredGroups = useMemo(() => {
    if (!activeName) return grouped;
    return grouped
      .map(([date, dayEntries]) => [
        date,
        dayEntries.filter((e) => namesMatch(e.driverName, activeName)),
      ] as const)
      .filter(([, dayEntries]) => dayEntries.length > 0);
  }, [grouped, activeName]);

  const displayGroups = activeName ? filteredGroups : grouped;

  return (
    <div className="space-y-4">
      {activeName && filteredGroups.length === 0 && (
        <div className="card border-dashed p-6 text-center text-sm text-muted-foreground">
          {activeName} için bu ayda vardiya kaydı yok.
        </div>
      )}

      {displayGroups.map(([date, dayEntries]) => (
        <section key={date} className="card overflow-hidden">
          <div
            className={cn(
              'flex items-center gap-3 border-b border-border px-5 py-4',
              isToday(date) && 'bg-brand/5'
            )}
          >
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl text-center',
                isToday(date) ? 'bg-brand text-brand-dark' : 'bg-muted'
              )}
            >
              <span className="text-lg font-bold leading-none">
                {new Date(date + 'T12:00:00').getDate()}
              </span>
            </div>
            <div>
              <h3 className="font-bold">{formatDateTr(date)}</h3>
              <p className="text-xs text-muted-foreground">{daySummary(dayEntries)}</p>
            </div>
            {isToday(date) && (
              <span className="ml-auto rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold text-brand-dark">
                BUGÜN
              </span>
            )}
          </div>

          <div className="divide-y divide-border/60">
            {dayEntries
              .sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))
              .map((e) => {
                const isMine = activeName && namesMatch(e.driverName, activeName);
                const kind = getShiftVisualKind(e.slotLabel, e.durationHours);
                return (
                  <div
                    key={e.id}
                    className={cn(
                      'flex items-center gap-4 px-5 py-4 transition hover:bg-muted/40',
                      isMine && 'bg-brand/5'
                    )}
                  >
                    <div className={cn('h-10 w-1 shrink-0 rounded-full', accentClasses(kind))} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {e.driverName}
                        {isMine && (
                          <span className="ml-2 text-xs font-bold text-brand-dark">(Siz)</span>
                        )}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTime(e.startTime)}
                        {e.endTime && ` – ${formatTime(e.endTime)}`}
                        {e.slotLabel && <span className="text-xs font-medium">· {e.slotLabel}</span>}
                      </p>
                    </div>
                    <ShiftBadge entry={e} size="md" />
                  </div>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
