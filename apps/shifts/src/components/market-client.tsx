'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Gavel,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Store,
  Tag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { useDriverIdentity } from '@/components/driver-identity';
import styles from '@/components/market.module.css';
import type {
  ShiftMarketListing,
  ShiftMarketOffer,
  BoardDurationChoice,
} from '@/lib/market-types';
import type { ShiftDuration, ShiftScheduleEntry } from '@/lib/types';
import {
  BOARD_DURATION_OPTIONS,
  formatDateCompactTr,
  formatDatePartsTr,
  formatIbanDisplay,
  formatListingDeadline,
  formatPrice,
  highestOffer,
  IBAN_PLACEHOLDER,
  lastOffer,
  MARKET_CLOSE_BEFORE_SHIFT_HOURS,
  MARKET_MAX_PRICE_4H,
  MARKET_MAX_PRICE_8H,
  MARKET_OFFER_STEP,
  marketMaxPrice,
  nextOfferMin,
  normalizeIban,
  parsePriceInput,
  resolveExpiresAt,
  resolveListingIban,
  sellerColorFor,
  shiftLabel,
  shiftsForDriver,
  sortOffersByAmount,
  validateListingInput,
  validateOffer,
} from '@/lib/market-utils';
import { cn, formatDateTr, formatMonthYear, namesMatch } from '@/lib/utils';

const IBAN_STORAGE_PREFIX = 'bisicab-market-iban:';

function ibanStorageKey(driverName: string): string {
  return `${IBAN_STORAGE_PREFIX}${driverName.trim().toLocaleLowerCase('tr')}`;
}

function readStoredIban(driverName: string): string {
  if (!driverName.trim() || typeof window === 'undefined') return '';
  const byName = localStorage.getItem(ibanStorageKey(driverName));
  if (byName?.trim()) return normalizeIban(byName);
  // Eski tek-anahtar kaydı (geçiş)
  const legacy = localStorage.getItem('bisicab-market-iban');
  return legacy?.trim() ? normalizeIban(legacy) : '';
}

function writeStoredIban(driverName: string, iban: string): void {
  if (!driverName.trim()) return;
  localStorage.setItem(ibanStorageKey(driverName), normalizeIban(iban));
}

type BoardFilter = 'open' | 'all' | 'mine' | 'sold';

interface MarketClientProps {
  initialListings: ShiftMarketListing[];
  driverNames: string[];
  entries: ShiftScheduleEntry[];
  year: number;
  month: number;
}

export function MarketClient({
  initialListings,
  entries,
  year,
  month,
}: MarketClientProps) {
  const { name: myName } = useDriverIdentity();
  const [listings, setListings] = useState(initialListings);
  const [showForm, setShowForm] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filter, setFilter] = useState<BoardFilter>('all');
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const myShifts = useMemo(() => shiftsForDriver(entries, myName), [entries, myName]);

  const openCount = useMemo(
    () => listings.filter((listing) => listing.status === 'open').length,
    [listings]
  );
  const soldCount = useMemo(
    () => listings.filter((listing) => listing.status === 'sold').length,
    [listings]
  );

  const boardListings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...listings]
      .filter((listing) => {
        if (filter === 'open' && listing.status !== 'open') return false;
        if (filter === 'sold' && listing.status !== 'sold') return false;
        if (filter === 'mine') {
          if (!myName.trim() || !namesMatch(listing.sellerName, myName)) return false;
        }
        if (!q) return true;
        return (
          listing.sellerName.toLowerCase().includes(q) ||
          listing.shiftDate.includes(q) ||
          (listing.slotLabel ?? '').toLowerCase().includes(q) ||
          (listing.note ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const dateCmp = a.shiftDate.localeCompare(b.shiftDate);
        if (dateCmp !== 0) return dateCmp;
        const timeA = (a.startTime ?? '99:99').slice(0, 5);
        const timeB = (b.startTime ?? '99:99').slice(0, 5);
        const timeCmp = timeA.localeCompare(timeB);
        if (timeCmp !== 0) return timeCmp;
        return a.createdAt.localeCompare(b.createdAt);
      });
  }, [listings, filter, query, myName]);

  const activeListing = useMemo(
    () => listings.find((listing) => listing.id === activeId) ?? null,
    [listings, activeId]
  );

  const upsertListing = useCallback((listing: ShiftMarketListing) => {
    setListings((prev) => {
      const index = prev.findIndex((item) => item.id === listing.id);
      if (index < 0) return [listing, ...prev];
      const next = [...prev];
      next[index] = listing;
      return next;
    });
  }, []);

  const handleCreated = (listing: ShiftMarketListing) => {
    upsertListing(listing);
    setShowForm(false);
    setFilter('all');
    setMessage('İlanınız panoya asıldı.');
    setError('');
  };

  const handleRemoved = (id: string) => {
    setListings((prev) => prev.filter((listing) => listing.id !== id));
    setActiveId(null);
    setMessage('İlan panodan kaldırıldı.');
  };

  const filters: { id: BoardFilter; label: string }[] = [
    { id: 'all', label: `Tümü (${listings.length})` },
    { id: 'open', label: `Açık (${openCount})` },
    { id: 'sold', label: `Satılan (${soldCount})` },
    { id: 'mine', label: 'Benim' },
  ];

  return (
    <AppShell
      title={
        <>
          <span className="text-brand">Vardiya</span> Pazarı
        </>
      }
      subtitle={`${formatMonthYear(year, month)} · ${openCount} açık ilan`}
    >
      <div className="animate-slide-up space-y-5">
        <section className={styles.hero}>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
            BisiCab · Vardiya Pazarı
          </p>
          <h2 className={styles.heroTitle}>
            Para <span className={styles.heroAccent}>dosttan</span> kazanılır
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            İhtiyacın olmayan vardiyayı taban fiyatla panoya as; arkadaşların teklif versin.
            İlanlar en geç vardiyadan {MARKET_CLOSE_BEFORE_SHIFT_HOURS} saat önce kapanır.
          </p>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <HowStep
            step="1"
            title="İlan ver"
            text="Satmak istediğin vardiyayı, taban fiyatı ve panoda kalma süresini seç."
          />
          <HowStep
            step="2"
            title="Teklif gelince"
            text="Diğer sürücüler panodaki nota dokunup teklif verir. Taban fiyatın altına inilemez."
          />
          <HowStep
            step="3"
            title="Süre dolunca"
            text={`En geç vardiyadan ${MARKET_CLOSE_BEFORE_SHIFT_HOURS} saat önce kapanır. Son teklif veren alır; teklif yoksa ilan kapanır.`}
          />
        </section>

        <section className="card overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-border/50 bg-gradient-to-br from-brand/10 to-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand/20">
                <Store className="h-5 w-5 text-brand-dark" />
              </div>
              <div>
                <h3 className="text-lg font-bold">İlan ver</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {myName
                    ? `${myName} olarak ilan açıyorsun · panoda kalma süresini sen seçersin.`
                    : 'Panoda kalma süresini seçerek ilan açabilirsiniz.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowForm((prev) => !prev);
                setMessage('');
                setError('');
              }}
              className="btn-primary shrink-0"
            >
              {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showForm ? 'Vazgeç' : 'İlan ver'}
            </button>
          </div>

          <div className="space-y-4 p-4 sm:p-6">
            {message && (
              <p className="flex items-center gap-2 rounded-xl bg-shift8-light px-4 py-3 text-sm font-medium text-shift8-dark">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {message}
              </p>
            )}
            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-danger">
                {error}
              </p>
            )}

            {showForm && (
              <ListingForm
                myName={myName}
                myShifts={myShifts}
                onCreated={handleCreated}
                onError={setError}
              />
            )}
          </div>
        </section>

        <section className="space-y-3">
          <div className={styles.ruleBanner} role="note">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-bold">
                İlanlar vardiya saatinden {MARKET_CLOSE_BEFORE_SHIFT_HOURS} saat önce kapanır
              </p>
              <p className="mt-0.5 text-sm leading-relaxed text-amber-900/80">
                Seçtiğin panoda kalma süresi ne olursa olsun, teklifler en geç vardiya
                başlangıcından {MARKET_CLOSE_BEFORE_SHIFT_HOURS} saat önce kesilir. Son teklif
                veren alır; teklif yoksa ilan kapanır.
              </p>
              <p className="mt-1.5 text-sm font-semibold leading-relaxed text-amber-950">
                Tavan fiyat: 4 saat {formatPrice(MARKET_MAX_PRICE_4H)} · 8 saat{' '}
                {formatPrice(MARKET_MAX_PRICE_8H)}. Teklifler aynı olamaz; her artış en az{' '}
                {MARKET_OFFER_STEP} ₺.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={cn(
                    'shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition',
                    filter === item.id
                      ? 'bg-brand-dark text-brand'
                      : 'bg-white text-muted-foreground ring-1 ring-border hover:bg-muted'
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="relative block w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="İsim, tarih veya vardiya ara…"
                className="input-field bg-white py-2.5 pl-9 text-sm"
              />
            </label>
          </div>

          <div className={styles.board}>
            {boardListings.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-black/10 bg-white/40 py-14 text-center">
                <p className="text-sm font-semibold text-foreground/80">
                  {listings.length === 0 ? 'Panoda henüz ilan yok.' : 'Bu filtreye uyan ilan yok.'}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {listings.length === 0
                    ? 'İlk ilanı sen ver — “İlan ver”e dokun.'
                    : 'Filtreyi veya aramayı değiştirmeyi dene.'}
                </p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {boardListings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    onOpen={() => setActiveId(listing.id)}
                  />
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {activeListing && (
        <ListingDetail
          listing={activeListing}
          myName={myName}
          onClose={() => setActiveId(null)}
          onUpdated={upsertListing}
          onRemoved={handleRemoved}
        />
      )}
    </AppShell>
  );
}

function HowStep({ step, title, text }: { step: string; title: string; text: string }) {
  return (
    <div className={styles.howCard}>
      <p className="text-[11px] font-black uppercase tracking-wider text-brand-deep">Adım {step}</p>
      <p className="mt-1 text-sm font-bold">{title}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}

function ListingForm({
  myName,
  myShifts,
  onCreated,
  onError,
}: {
  myName: string;
  myShifts: ShiftScheduleEntry[];
  onCreated: (listing: ShiftMarketListing) => void;
  onError: (message: string) => void;
}) {
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [manual, setManual] = useState(myShifts.length === 0);
  const [manualDate, setManualDate] = useState('');
  const [manualSlot, setManualSlot] = useState('');
  const [manualDuration, setManualDuration] = useState<ShiftDuration>(8);
  const [price, setPrice] = useState('');
  const [iban, setIban] = useState('');
  const [boardHours, setBoardHours] = useState<BoardDurationChoice>(12);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setManual(myShifts.length === 0);
    setSelectedShiftId('');
  }, [myShifts.length, myName]);

  useEffect(() => {
    setIban(readStoredIban(myName));
  }, [myName]);

  const selectedShift = myShifts.find((shift) => shift.id === selectedShiftId) ?? null;
  const formDuration: ShiftDuration = manual
    ? manualDuration
    : selectedShift?.durationHours === 4
      ? 4
      : 8;
  const formMaxPrice = marketMaxPrice(formDuration);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');

    const minPrice = parsePriceInput(price);
    const shiftDate = manual ? manualDate : (selectedShift?.shiftDate ?? '');

    const startTime = manual ? null : selectedShift?.startTime ?? null;
    const expiresAt = resolveExpiresAt({
      shiftDate,
      startTime,
      boardHours,
    });
    const validationError = validateListingInput({
      sellerName: myName,
      shiftDate,
      startTime,
      durationHours: formDuration,
      minPrice,
      iban,
      expiresAt,
    });
    if (validationError) {
      onError(validationError);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerName: myName,
          shiftDate,
          slotLabel: manual ? manualSlot || null : selectedShift?.slotLabel ?? null,
          startTime,
          endTime: manual ? null : selectedShift?.endTime ?? null,
          durationHours: manual ? manualDuration : selectedShift?.durationHours ?? 8,
          minPrice,
          iban,
          note: note || null,
          boardHours,
          expiresAt,
        }),
      });

      const text = await res.text();
      const json = text ? (JSON.parse(text) as { error?: string; listing?: ShiftMarketListing }) : {};
      if (!res.ok) throw new Error(json.error ?? 'İlan kaydedilemedi');
      if (!json.listing) throw new Error('Sunucudan geçersiz yanıt alındı');

      writeStoredIban(myName, iban);
      onCreated(json.listing);
      setPrice('');
      setNote('');
      setSelectedShiftId('');
      setManualDate('');
      setManualSlot('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'İlan kaydedilemedi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-border/70 bg-canvas/40 p-4 sm:p-5"
    >
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-bold">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Satılacak vardiya
          </p>
          {myShifts.length > 0 && (
            <button
              type="button"
              onClick={() => setManual((prev) => !prev)}
              className="text-xs font-semibold text-brand-dark underline underline-offset-2"
            >
              {manual ? 'Çizelgeden seç' : 'Elle gir'}
            </button>
          )}
        </div>

        {manual ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="date"
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              className="input-field bg-white text-sm"
              aria-label="Vardiya tarihi"
            />
            <input
              value={manualSlot}
              onChange={(e) => setManualSlot(e.target.value)}
              placeholder="Örn: F1 veya 16:30–20:30"
              className="input-field bg-white text-sm"
              aria-label="Vardiya etiketi"
            />
            <select
              value={manualDuration}
              onChange={(e) => setManualDuration(Number(e.target.value) === 4 ? 4 : 8)}
              className="input-field bg-white text-sm"
              aria-label="Vardiya süresi"
            >
              <option value={4}>4 saat</option>
              <option value={8}>8 saat</option>
            </select>
          </div>
        ) : myShifts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
            Bu ay için çizelgede vardiyanız görünmüyor. “Elle gir” ile ekleyebilirsiniz.
          </p>
        ) : (
          <ul className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {myShifts.map((shift) => {
              const selected = shift.id === selectedShiftId;
              return (
                <li key={shift.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedShiftId(shift.id)}
                    className={cn(
                      'w-full rounded-xl border px-3 py-2.5 text-left transition',
                      selected
                        ? 'border-brand bg-brand/15 shadow-glow'
                        : 'border-border bg-white hover:border-brand/40'
                    )}
                  >
                    <p className="text-sm font-semibold">{formatDateTr(shift.shiftDate)}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{shiftLabel(shift)}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="market-price"
            className="mb-2 flex items-center gap-2 text-sm font-bold"
          >
            <Tag className="h-4 w-4 text-muted-foreground" />
            Taban fiyat (₺)
          </label>
          <input
            id="market-price"
            type="number"
            inputMode="decimal"
            min={1}
            max={formMaxPrice}
            step="1"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder={`Örn: ${Math.min(250, formMaxPrice)}`}
            className="input-field bg-white"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Tavan: {formatPrice(formMaxPrice)} ({formDuration === 4 ? '4' : '8'} saat). Teklifler bu
            aralıkta kalır.
          </p>
        </div>

        <div>
          <label htmlFor="market-iban" className="mb-2 flex items-center gap-2 text-sm font-bold">
            <Coins className="h-4 w-4 text-muted-foreground" />
            Senin IBAN’ın
          </label>
          <input
            id="market-iban"
            value={formatIbanDisplay(iban)}
            onChange={(e) => setIban(normalizeIban(e.target.value))}
            placeholder={IBAN_PLACEHOLDER}
            className="input-field bg-white font-mono text-sm tracking-wide"
            autoComplete="off"
            spellCheck={false}
            required
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Her satıcı kendi IBAN’ını girer — post-itte sadece o görünür ve kopyalanır.
          </p>
        </div>
      </div>

      <div>
        <label htmlFor="market-board-hours" className="mb-2 flex items-center gap-2 text-sm font-bold">
          <Clock className="h-4 w-4 text-muted-foreground" />
          Panoda kalma süresi
        </label>
        <select
          id="market-board-hours"
          value={String(boardHours)}
          onChange={(e) => {
            const v = e.target.value;
            setBoardHours(v === 'shift' ? 'shift' : Number(v));
          }}
          className="input-field bg-white"
        >
          {BOARD_DURATION_OPTIONS.map((opt) => (
            <option key={String(opt.value)} value={String(opt.value)}>
              {opt.label}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Süre bitince teklifler kapanır. En geç vardiyadan {MARKET_CLOSE_BEFORE_SHIFT_HOURS} saat
          önce kesilir.
          {(() => {
            const shiftDate = manual ? manualDate : selectedShift?.shiftDate ?? '';
            const startTime = manual ? null : selectedShift?.startTime ?? null;
            if (!shiftDate) return null;
            const preview = formatListingDeadline({
              shiftDate,
              startTime,
              expiresAt: resolveExpiresAt({ shiftDate, startTime, boardHours }),
            });
            return (
              <>
                {' '}
                · Kapanış: <span className="font-semibold text-foreground">{preview}</span>
              </>
            );
          })()}
        </p>
      </div>

      <div>
        <label htmlFor="market-note" className="mb-2 flex items-center gap-2 text-sm font-bold">
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          Not (isteğe bağlı)
        </label>
        <textarea
          id="market-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Kısa açıklama…"
          className="input-field resize-none bg-white"
        />
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
        {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
        Panoya as
      </button>
    </form>
  );
}

function IbanCopyRow({
  iban,
  compact,
  stopPropagation,
}: {
  iban: string;
  compact?: boolean;
  stopPropagation?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const raw = normalizeIban(iban);
  const display = formatIbanDisplay(raw);

  if (!raw) {
    return (
      <div
        className={cn(
          'rounded-lg border border-dashed border-amber-300/80 bg-amber-50/80 text-amber-950',
          compact ? 'px-2 py-1.5 text-[10px] font-semibold' : 'px-3 py-2.5 text-xs font-semibold'
        )}
      >
        IBAN girilmemiş — satıcı eklemeli
      </div>
    );
  }

  const handleCopy = async (e: React.MouseEvent) => {
    if (stopPropagation) e.stopPropagation();
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        'relative z-10 flex w-full items-center gap-1.5 rounded-lg border border-black/10 bg-white/50 text-left transition hover:bg-white/80 active:scale-[0.99]',
        compact ? 'px-2 py-1.5' : 'px-3 py-2.5'
      )}
      title="IBAN kopyala"
    >
      <span className="min-w-0 flex-1">
        {!compact && (
          <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wide opacity-55">
            IBAN
          </span>
        )}
        <span
          className={cn(
            'block font-mono font-bold leading-tight tracking-wide',
            compact ? 'truncate text-[10px]' : 'break-all text-xs sm:text-sm'
          )}
        >
          {display}
        </span>
      </span>
      <span
        className={cn(
          'inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-bold',
          copied ? 'bg-shift8 text-white' : 'bg-black/10'
        )}
      >
        {copied ? <CheckCircle2 className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        {copied ? 'Kopyalandı' : 'Kopyala'}
      </span>
    </button>
  );
}

function ListingCard({
  listing,
  onOpen,
}: {
  listing: ShiftMarketListing;
  onOpen: () => void;
}) {
  const latest = lastOffer(listing.offers);
  const sold = listing.status === 'sold';
  const cancelled = listing.status === 'cancelled';
  const open = listing.status === 'open';
  const deadlineLabel = formatListingDeadline(listing);
  const offerCount = listing.offers.length;
  const tone = sellerColorFor(listing.sellerName);
  const dateParts = formatDatePartsTr(listing.shiftDate);

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          styles.listingCard,
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
          (sold || cancelled) && styles.listingCardMuted
        )}
        style={{ borderColor: `${tone.bar}55` }}
      >
        <span className={styles.sellerBar} style={{ backgroundColor: tone.bar }} aria-hidden />

        <div
          className="flex items-start justify-between gap-3 border-b px-4 py-3 pl-5"
          style={{ backgroundColor: tone.soft, borderColor: `${tone.bar}33` }}
        >
          <div className="min-w-0">
            <p className={styles.metaLabel} style={{ color: tone.text }}>
              Satıcı
            </p>
            <p
              className="mt-0.5 flex items-center gap-1.5 truncate text-base font-bold"
              style={{ color: tone.text }}
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black text-white"
                style={{ backgroundColor: tone.bar }}
              >
                {listing.sellerName.charAt(0)}
              </span>
              {listing.sellerName}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span
              className={cn(
                'inline-flex rounded-lg px-2.5 py-1 text-xs font-black text-white',
                listing.durationHours === 4 ? 'bg-shift4' : 'bg-shift8'
              )}
            >
              {listing.durationHours === 4 ? '4 saat' : '8 saat'}
            </span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                open && 'bg-white/80 text-shift8-dark',
                sold && 'bg-red-100 text-red-700',
                cancelled && 'bg-white/70 text-muted-foreground'
              )}
            >
              {open ? 'Açık' : sold ? 'Satıldı' : 'Kapandı'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 px-4 py-3 pl-5">
          <div
            className={styles.dateBadge}
            style={{ backgroundColor: tone.soft, color: tone.text }}
          >
            <span className={styles.dateDay}>{dateParts.day}</span>
            <span className={styles.dateMonth}>{dateParts.month.slice(0, 3)}</span>
            <span className={styles.dateWeekday}>{dateParts.weekday}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className={styles.metaLabel}>Vardiya</p>
            <p className="mt-0.5 text-base font-bold text-foreground">
              {formatDateCompactTr(listing.shiftDate)}
            </p>
            <p className="mt-1 flex items-center gap-1.5 truncate text-sm font-semibold text-muted-foreground">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {shiftLabel(listing)}
            </p>
          </div>
        </div>

        <div className="mx-4 mb-1 ml-5 grid grid-cols-2 gap-2 rounded-xl bg-canvas/70 p-3">
          <div>
            <p className={styles.metaLabel}>{sold ? 'Satış fiyatı' : 'Taban fiyat'}</p>
            <p className="mt-1 text-lg font-black tracking-tight text-foreground">
              {formatPrice(sold ? (listing.soldPrice ?? listing.minPrice) : listing.minPrice)}
            </p>
          </div>
          <div>
            <p className={styles.metaLabel}>
              {sold ? 'Alan' : latest ? 'Son teklif' : 'Teklifler'}
            </p>
            {sold && listing.soldToName ? (
              <>
                <p className="mt-1 truncate text-sm font-bold text-shift8-dark">
                  {listing.soldToName}
                </p>
                {listing.soldPrice != null && (
                  <p className="text-xs font-semibold text-muted-foreground">
                    {formatPrice(listing.soldPrice)}
                  </p>
                )}
              </>
            ) : latest ? (
              <>
                <p className="mt-1 text-lg font-black tracking-tight text-brand-dark">
                  {formatPrice(latest.amount)}
                </p>
                <p className="flex items-center gap-1 truncate text-xs font-semibold text-muted-foreground">
                  <TrendingUp className="h-3 w-3 shrink-0" />
                  {latest.bidderName}
                  {offerCount > 1 ? ` · ${offerCount} teklif` : ''}
                </p>
              </>
            ) : (
              <p className="mt-1 text-sm font-semibold text-muted-foreground">Henüz yok</p>
            )}
          </div>
        </div>

        <div className="mx-4 mb-3 ml-5">
          <IbanCopyRow iban={resolveListingIban(listing)} compact stopPropagation />
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 px-4 py-2.5 pl-5">
          {open ? (
            <p className="text-[11px] font-semibold text-muted-foreground">
              Kapanış · <span className="text-foreground">{deadlineLabel}</span>
            </p>
          ) : (
            <p className="text-[11px] font-semibold text-muted-foreground">
              {sold ? 'Satış tamamlandı' : 'Süre doldu'}
            </p>
          )}
          <span className="text-[11px] font-bold" style={{ color: tone.bar }}>
            Detay →
          </span>
        </div>
      </button>
    </li>
  );
}

function suggestedAmounts(minPrice: number, bestAmount: number | null, maxPrice: number): number[] {
  const nextMin = bestAmount != null ? bestAmount + MARKET_OFFER_STEP : minPrice;
  const bumps = [nextMin, nextMin + MARKET_OFFER_STEP, nextMin + MARKET_OFFER_STEP * 2, maxPrice];
  return [...new Set(bumps.map((n) => Math.round(n)))]
    .filter((n) => n >= nextMin && n <= maxPrice)
    .slice(0, 4);
}

function ListingDetail({
  listing,
  myName,
  onClose,
  onUpdated,
  onRemoved,
}: {
  listing: ShiftMarketListing;
  myName: string;
  onClose: () => void;
  onUpdated: (listing: ShiftMarketListing) => void;
  onRemoved: (id: string) => void;
}) {
  const best = highestOffer(listing.offers);
  const latest = lastOffer(listing.offers);
  const minRequired = nextOfferMin(listing);
  const maxPrice = marketMaxPrice(listing.durationHours);
  const [amount, setAmount] = useState(String(Math.min(minRequired, maxPrice)));
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState(false);
  const [editPrice, setEditPrice] = useState(String(listing.minPrice));
  const [editIban, setEditIban] = useState(resolveListingIban(listing));
  const [editNote, setEditNote] = useState(listing.note ?? '');
  const [editDate, setEditDate] = useState(listing.shiftDate);
  const [editSlot, setEditSlot] = useState(listing.slotLabel ?? '');
  const [editDuration, setEditDuration] = useState<ShiftDuration>(listing.durationHours);
  const [editBoardHours, setEditBoardHours] = useState<BoardDurationChoice>(12);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    setAmount(String(Math.min(minRequired, maxPrice)));
    setNote('');
    setError('');
    setSuccess('');
    setEditing(false);
    setEditPrice(String(listing.minPrice));
    setEditIban(resolveListingIban(listing));
    setEditNote(listing.note ?? '');
    setEditDate(listing.shiftDate);
    setEditSlot(listing.slotLabel ?? '');
    setEditDuration(listing.durationHours);
    setEditBoardHours(12);
  }, [listing, minRequired, maxPrice]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const isSeller = Boolean(myName.trim()) && namesMatch(listing.sellerName, myName);
  const offers = sortOffersByAmount(listing.offers);
  const chronological = [...listing.offers].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  const parsedAmount = parsePriceInput(amount);
  const chips = suggestedAmounts(listing.minPrice, best?.amount ?? null, maxPrice);
  const canBid = listing.status === 'open' && !isSeller;
  const offerError =
    parsedAmount == null || !myName.trim()
      ? null
      : validateOffer(listing, myName, parsedAmount);
  const offerReady = Boolean(myName.trim() && parsedAmount != null && !offerError);
  const deadlineLabel = formatListingDeadline(listing);
  const sellerTone = sellerColorFor(listing.sellerName);
  const dateParts = formatDatePartsTr(listing.shiftDate);

  const liveHint = (() => {
    if (parsedAmount == null) {
      return best
        ? `En az ${formatPrice(minRequired)} (+${MARKET_OFFER_STEP} ₺)`
        : `En az ${formatPrice(listing.minPrice)} girmelisiniz.`;
    }
    if (offerError) return offerError;
    if (latest && namesMatch(latest.bidderName, myName)) {
      return 'Şu an son teklifi siz verdiniz — vardiya saati gelince siz alırsınız.';
    }
    return `Teklifler ${MARKET_OFFER_STEP} ₺ artarak verilir. Son teklif veren alır.`;
  })();

  const handleOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const parsed = parsePriceInput(amount);
    if (parsed === null) {
      setError('Geçerli bir tutar girin');
      return;
    }

    const validationError = validateOffer(listing, myName, parsed);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/market/${listing.id}/offers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bidderName: myName, amount: parsed, note: note || null }),
      });
      const text = await res.text();
      const json = text ? (JSON.parse(text) as { error?: string; listing?: ShiftMarketListing }) : {};
      if (!res.ok) throw new Error(json.error ?? 'Teklif kaydedilemedi');
      if (!json.listing) throw new Error('Sunucudan geçersiz yanıt alındı');

      onUpdated(json.listing);
      setSuccess(`Teklifiniz alındı: ${formatPrice(parsed)}. Son teklif sizde.`);
      setNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Teklif kaydedilemedi');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (offer: ShiftMarketOffer) => {
    if (
      !window.confirm(
        `${offer.bidderName} — ${formatPrice(offer.amount)} teklifini şimdi kabul ediyor musunuz?`
      )
    ) {
      return;
    }

    setAcceptingId(offer.id);
    setError('');
    try {
      const res = await fetch(`/api/market/${listing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offerId: offer.id, actorName: myName }),
      });
      const text = await res.text();
      const json = text ? (JSON.parse(text) as { error?: string; listing?: ShiftMarketListing }) : {};
      if (!res.ok) throw new Error(json.error ?? 'Teklif kabul edilemedi');
      if (json.listing) onUpdated(json.listing);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Teklif kabul edilemedi');
    } finally {
      setAcceptingId(null);
    }
  };

  const handleRemove = async () => {
    if (!window.confirm('Bu ilanı panodan kaldırmak istediğinize emin misiniz?')) return;

    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/market/${listing.id}?actorName=${encodeURIComponent(myName)}`,
        { method: 'DELETE' }
      );
      const text = await res.text();
      const json = text ? (JSON.parse(text) as { error?: string }) : {};
      if (!res.ok) throw new Error(json.error ?? 'İlan kaldırılamadı');
      onRemoved(listing.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İlan kaldırılamadı');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const minPrice = parsePriceInput(editPrice);
    const expiresAt = resolveExpiresAt({
      shiftDate: editDate,
      startTime: listing.startTime,
      boardHours: editBoardHours,
    });
    const validationError = validateListingInput({
      sellerName: myName,
      shiftDate: editDate,
      startTime: listing.startTime,
      durationHours: editDuration,
      minPrice,
      iban: editIban,
      expiresAt,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/market/${listing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorName: myName,
          shiftDate: editDate,
          slotLabel: editSlot || null,
          startTime: listing.startTime,
          endTime: listing.endTime,
          durationHours: editDuration,
          minPrice,
          iban: editIban,
          note: editNote || null,
          boardHours: editBoardHours,
          expiresAt,
        }),
      });
      const text = await res.text();
      const json = text ? (JSON.parse(text) as { error?: string; listing?: ShiftMarketListing }) : {};
      if (!res.ok) throw new Error(json.error ?? 'İlan güncellenemedi');
      if (!json.listing) throw new Error('Sunucudan geçersiz yanıt alındı');

      writeStoredIban(myName, editIban);
      onUpdated(json.listing);
      setEditing(false);
      setSuccess('İlan güncellendi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İlan güncellenemedi');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSaveIbanOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const iban = normalizeIban(editIban);
    if (!iban) {
      setError('IBAN girin');
      return;
    }
    if (!/^TR\d{24}$/.test(iban)) {
      setError('Geçerli bir TR IBAN girin (TR + 24 rakam)');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/market/${listing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorName: myName,
          iban,
        }),
      });
      const text = await res.text();
      const json = text ? (JSON.parse(text) as { error?: string; listing?: ShiftMarketListing }) : {};
      if (!res.ok) throw new Error(json.error ?? 'IBAN kaydedilemedi');
      if (!json.listing) throw new Error('Sunucudan geçersiz yanıt alındı');

      writeStoredIban(myName, iban);
      onUpdated(json.listing);
      setEditing(false);
      setSuccess('IBAN kaydedildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'IBAN kaydedilemedi');
    } finally {
      setSavingEdit(false);
    }
  };

  const listingIban = resolveListingIban(listing);
  const canEditIbanOnly = isSeller && listing.status !== 'open';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${listing.sellerName} ilanı`}
      onClick={onClose}
    >
      <div className={styles.offerSheet} onClick={(e) => e.stopPropagation()}>
        <div
          className="shrink-0 border-b px-5 py-4"
          style={{ backgroundColor: sellerTone.soft, borderColor: `${sellerTone.bar}44` }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p
                className="text-[10px] font-bold uppercase tracking-wide"
                style={{ color: sellerTone.text }}
              >
                Satıcı
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black text-white"
                  style={{ backgroundColor: sellerTone.bar }}
                >
                  {listing.sellerName.charAt(0)}
                </span>
                <p className="truncate text-lg font-bold" style={{ color: sellerTone.text }}>
                  {listing.sellerName}
                </p>
                <span
                  className={cn(
                    'inline-flex shrink-0 rounded-lg px-2.5 py-0.5 text-xs font-black text-white',
                    listing.durationHours === 4 ? 'bg-shift4' : 'bg-shift8'
                  )}
                >
                  {listing.durationHours === 4 ? '4 saat' : '8 saat'}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div
                  className={styles.dateBadge}
                  style={{ backgroundColor: '#fff', color: sellerTone.text }}
                >
                  <span className={styles.dateDay}>{dateParts.day}</span>
                  <span className={styles.dateMonth}>{dateParts.month.slice(0, 3)}</span>
                  <span className={styles.dateWeekday}>{dateParts.weekday}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold" style={{ color: sellerTone.text }}>
                    {formatDateTr(listing.shiftDate)}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{shiftLabel(listing)}</p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-muted-foreground transition hover:bg-white/70"
              aria-label="Kapat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-white/80 px-3 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Taban fiyat
              </p>
              <p className="mt-1 text-base font-black">{formatPrice(listing.minPrice)}</p>
            </div>
            <div className="rounded-2xl bg-white/80 px-3 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-brand-dark/70">
                Son teklif
              </p>
              <p className="mt-1 truncate text-base font-black text-brand-dark">
                {latest ? formatPrice(latest.amount) : '—'}
              </p>
              {latest && (
                <p className="mt-0.5 truncate text-[11px] font-semibold text-brand-dark/70">
                  {latest.bidderName}
                </p>
              )}
            </div>
            <div className="rounded-2xl bg-white/80 px-3 py-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Kapanış
              </p>
              <p className="mt-1 text-xs font-black leading-snug">{deadlineLabel}</p>
              <p className="mt-1 text-[10px] font-semibold text-muted-foreground">
                max. vardiya −{MARKET_CLOSE_BEFORE_SHIFT_HOURS}s
              </p>
            </div>
          </div>

          {listing.status === 'open' && latest && (
            <p className="mt-3 rounded-xl bg-brand/10 px-3 py-2 text-xs font-semibold text-brand-dark">
              Şu an önde: {latest.bidderName} — süre dolunca vardiya ona geçer.
            </p>
          )}

          <div className="mt-3 space-y-2">
            {!editing && <IbanCopyRow iban={listingIban} />}
            {canEditIbanOnly && editing && (
              <form
                onSubmit={handleSaveIbanOnly}
                noValidate
                className="space-y-2 rounded-xl border border-brand/30 bg-white/80 p-3"
              >
                <label className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  Ödeme IBAN’ı
                </label>
                <input
                  value={formatIbanDisplay(editIban)}
                  onChange={(e) => setEditIban(normalizeIban(e.target.value))}
                  placeholder={IBAN_PLACEHOLDER}
                  className="input-field bg-white font-mono text-sm tracking-wide"
                  autoComplete="off"
                  spellCheck={false}
                />
                <div className="flex gap-2">
                  <button type="submit" disabled={savingEdit} className="btn-primary flex-1 py-2 text-sm">
                    {savingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : 'IBAN kaydet'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setEditIban(listingIban);
                      setError('');
                    }}
                    className="rounded-xl px-3 text-xs font-semibold text-muted-foreground underline"
                  >
                    Vazgeç
                  </button>
                </div>
              </form>
            )}
            {isSeller && !listingIban && !editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setError('');
                  setSuccess('');
                }}
                className="text-xs font-bold text-brand-dark underline underline-offset-2"
              >
                IBAN ekle
              </button>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {!editing && listing.note && (
            <p className="flex items-start gap-2 rounded-xl bg-canvas/60 px-4 py-3 text-sm italic text-muted-foreground">
              <MessageSquare className="mt-0.5 h-4 w-4 shrink-0" />
              {listing.note}
            </p>
          )}

          {listing.status === 'sold' && (
            <p className="rounded-xl bg-shift8-light px-4 py-3 text-sm font-semibold text-shift8-dark">
              Satıldı — {listing.soldToName} · {formatPrice(listing.soldPrice ?? listing.minPrice)}.
              Vardiya çizelgede alıcıya geçer.
            </p>
          )}
          {listing.status === 'cancelled' && (
            <p className="rounded-xl bg-muted px-4 py-3 text-sm font-semibold text-muted-foreground">
              Süre doldu, teklif gelmedi — ilan kapandı.
            </p>
          )}

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-danger">
              {error}
            </p>
          )}
          {success && (
            <p className="flex items-center gap-2 rounded-xl bg-shift8-light px-4 py-3 text-sm font-medium text-shift8-dark">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {success}
            </p>
          )}

          {isSeller && listing.status === 'open' && editing && (
            <form
              onSubmit={handleSaveEdit}
              noValidate
              className="space-y-4 rounded-2xl border border-brand/30 bg-brand/8 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-bold">
                  <Pencil className="h-4 w-4 text-brand-dark" />
                  İlanı düzenle
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setError('');
                  }}
                  className="text-xs font-semibold text-muted-foreground underline underline-offset-2"
                >
                  Vazgeç
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Vardiya tarihi
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="input-field bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Süre
                  </label>
                  <select
                    value={editDuration}
                    onChange={(e) => setEditDuration(Number(e.target.value) === 4 ? 4 : 8)}
                    className="input-field bg-white text-sm"
                  >
                    <option value={4}>4 saat</option>
                    <option value={8}>8 saat</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Slot / etiket
                </label>
                <input
                  value={editSlot}
                  onChange={(e) => setEditSlot(e.target.value)}
                  placeholder="Örn: F1 veya 16:30–20:30"
                  className="input-field bg-white text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Taban fiyat (₺)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={1}
                    max={marketMaxPrice(editDuration)}
                    step="1"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="input-field bg-white text-sm"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Tavan {formatPrice(marketMaxPrice(editDuration))}
                  </p>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    IBAN
                  </label>
                  <input
                    value={formatIbanDisplay(editIban)}
                    onChange={(e) => setEditIban(normalizeIban(e.target.value))}
                    placeholder={IBAN_PLACEHOLDER}
                    className="input-field bg-white font-mono text-sm tracking-wide"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Panoda kalma süresi
                </label>
                <select
                  value={String(editBoardHours)}
                  onChange={(e) => {
                    const v = e.target.value;
                    setEditBoardHours(v === 'shift' ? 'shift' : Number(v));
                  }}
                  className="input-field bg-white text-sm"
                >
                  {BOARD_DURATION_OPTIONS.map((opt) => (
                    <option key={String(opt.value)} value={String(opt.value)}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Yeni kapanış:{' '}
                  {formatListingDeadline({
                    shiftDate: editDate,
                    startTime: listing.startTime,
                    expiresAt: resolveExpiresAt({
                      shiftDate: editDate,
                      startTime: listing.startTime,
                      boardHours: editBoardHours,
                    }),
                  })}
                  {' '}
                  (en geç vardiyadan {MARKET_CLOSE_BEFORE_SHIFT_HOURS} saat önce)
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Not
                </label>
                <textarea
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  rows={2}
                  placeholder="Kısa açıklama…"
                  className="input-field resize-none bg-white text-sm"
                />
              </div>

              <button type="submit" disabled={savingEdit} className="btn-primary w-full py-3">
                {savingEdit ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Kaydet
              </button>
            </form>
          )}

          <div>
            <p className="mb-3 flex items-center gap-2 text-sm font-bold">
              <Gavel className="h-4 w-4 text-muted-foreground" />
              Teklifler
              <span className="font-normal text-muted-foreground">({offers.length})</span>
            </p>

            {chronological.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                Henüz teklif yok. İlk teklifi siz verin.
              </p>
            ) : (
              <ul className="space-y-2">
                {chronological.map((offer, index) => (
                  <li
                    key={offer.id}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3',
                      index === 0 && listing.status === 'open'
                        ? 'border-brand/50 bg-brand/10'
                        : 'border-border/60 bg-canvas/40'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold">{offer.bidderName}</p>
                        {index === 0 && listing.status === 'open' && (
                          <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-brand-dark">
                            Son
                          </span>
                        )}
                      </div>
                      {offer.note && (
                        <p className="mt-0.5 truncate text-xs italic text-muted-foreground">
                          {offer.note}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black">{formatPrice(offer.amount)}</span>
                      {isSeller && listing.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => handleAccept(offer)}
                          disabled={acceptingId === offer.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-shift8 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-shift8-dark disabled:opacity-50"
                        >
                          {acceptingId === offer.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Şimdi sat
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {isSeller && (listing.status === 'open' || listing.status === 'sold') && (
            <div className="grid gap-2 sm:grid-cols-2">
              {!editing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(true);
                    setError('');
                    setSuccess('');
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm font-semibold text-brand-dark transition hover:bg-brand/20"
                >
                  <Pencil className="h-4 w-4" />
                  {listing.status === 'sold' ? 'IBAN ekle / düzelt' : 'Düzenle'}
                </button>
              )}
              {listing.status === 'open' && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={loading}
                className={cn(
                  'inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3 text-sm font-semibold text-danger transition hover:bg-red-50 disabled:opacity-50',
                  editing && 'sm:col-span-2'
                )}
              >
                <Trash2 className="h-4 w-4" />
                İlanı panodan kaldır
              </button>
              )}
            </div>
          )}
        </div>

        {canBid && (
          <form
            onSubmit={handleOffer}
            noValidate
            className="shrink-0 space-y-3 border-t border-border/70 bg-white px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-sm font-bold">
                <Coins className="h-4 w-4 text-muted-foreground" />
                Teklif ver
              </p>
              <p className="text-[11px] font-semibold text-muted-foreground">
                {formatPrice(minRequired)} – {formatPrice(maxPrice)} · +{MARKET_OFFER_STEP} ₺
              </p>
            </div>

            <p className="text-xs text-muted-foreground">
              Teklif veren: <span className="font-semibold text-foreground">{myName}</span>
            </p>

            <div className="flex flex-wrap gap-1.5">
              {chips.map((value) => {
                const active = parsedAmount === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAmount(String(value))}
                    className={cn(styles.quickChip, active && styles.quickChipActive)}
                  >
                    {formatPrice(value)}
                  </button>
                );
              })}
            </div>

            <div className={styles.amountField}>
              <span className="text-lg font-bold text-muted-foreground">₺</span>
              <input
                type="number"
                inputMode="decimal"
                min={minRequired}
                max={maxPrice}
                step={MARKET_OFFER_STEP}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={String(minRequired)}
                aria-label="Teklif tutarı"
              />
            </div>

            <p
              className={cn(
                'text-xs font-medium',
                offerReady ? 'text-shift8-dark' : 'text-muted-foreground'
              )}
            >
              {liveHint}
            </p>

            <details>
              <summary className="cursor-pointer text-xs font-semibold text-muted-foreground underline-offset-2 hover:underline">
                Not ekle (isteğe bağlı)
              </summary>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Kısa bir not…"
                className="input-field mt-2 resize-none bg-canvas/50 text-sm"
              />
            </details>

            <button
              type="submit"
              disabled={loading || !myName.trim()}
              className="btn-primary w-full py-3.5 text-base"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Gavel className="h-4 w-4" />
              )}
              {parsedAmount != null ? `${formatPrice(parsedAmount)} teklif et` : 'Teklif et'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
