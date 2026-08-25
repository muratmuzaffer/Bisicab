'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  HelpCircle,
  Loader2,
  MapPin,
  RefreshCw,
  Settings,
  Sparkles,
  Users,
  Banknote,
} from 'lucide-react';
import { useOptionalDriverIdentity } from '@/components/driver-identity';
import {
  CloseToast,
  PanelPicker,
  PassengerStepper,
  RouteField,
} from '@/components/panel-picker';
import {
  PANEL_FARE_TRY,
  PANEL_MAX_PASSENGERS,
  PANEL_STOPS,
} from '@/lib/panel-stops';
import type { BoardingEntry } from '@/lib/panel-types';
import {
  buildBoardingMessage,
  formatPriceTr,
  greetingForNow,
  todayIsoDateIstanbul,
} from '@/lib/panel-utils';
import { cn } from '@/lib/utils';

type PickerKind = 'personnel' | 'start' | 'end' | null;

export function PanelClient({ driverNames }: { driverNames: string[] }) {
  const identity = useOptionalDriverIdentity();
  const loggedInName =
    identity?.authenticated && identity.name.trim() ? identity.name.trim() : null;

  const [personnel, setPersonnel] = useState<string | null>(null);
  const [startId, setStartId] = useState<string | null>(null);
  const [endId, setEndId] = useState<string | null>(null);
  const [men, setMen] = useState(0);
  const [women, setWomen] = useState(0);
  const [boys, setBoys] = useState(0);
  const [girls, setGirls] = useState(0);
  const [priceTry, setPriceTry] = useState(PANEL_FARE_TRY);
  const [picker, setPicker] = useState<PickerKind>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [recent, setRecent] = useState<BoardingEntry[]>([]);

  useEffect(() => {
    if (loggedInName) {
      setPersonnel(loggedInName);
      setPicker((p) => (p === 'personnel' ? null : p));
    } else {
      setPersonnel(null);
    }
  }, [loggedInName]);

  const effectivePersonnel = loggedInName ?? personnel;
  const nameLocked = Boolean(loggedInName);

  const start = PANEL_STOPS.find((s) => s.id === startId) ?? null;
  const end = PANEL_STOPS.find((s) => s.id === endId) ?? null;
  const children = boys + girls;
  const totalPassengers = men + women + children;
  const remaining = PANEL_MAX_PASSENGERS - totalPassengers;

  const personnelItems = useMemo(
    () =>
      driverNames.map((name) => ({
        id: name,
        name,
        emojis: '👤🚕✨',
      })),
    [driverNames]
  );

  const loadRecent = useCallback(async () => {
    try {
      const res = await fetch(`/api/panel/boardings?date=${todayIsoDateIstanbul()}`, {
        cache: 'no-store',
      });
      const json = (await res.json()) as { boardings?: BoardingEntry[] };
      if (Array.isArray(json.boardings)) setRecent(json.boardings.slice(0, 8));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  const reset = () => {
    setStartId(null);
    setEndId(null);
    setMen(0);
    setWomen(0);
    setBoys(0);
    setGirls(0);
    setPriceTry(PANEL_FARE_TRY);
    setError('');
    if (!nameLocked) setPersonnel(null);
  };

  const swapRoute = () => {
    setStartId(endId);
    setEndId(startId);
  };

  const setQuick = (id: string) => {
    if (!startId) setStartId(id);
    else if (!endId && id !== startId) setEndId(id);
    else if (id !== endId) setStartId(id);
  };

  const handleSave = async () => {
    setError('');
    setToast(null);
    if (!effectivePersonnel) {
      setError('Listeden adını seç.');
      setPicker('personnel');
      return;
    }
    if (!start || !end) {
      setError('Başlangıç ve varış duraklarını seç.');
      return;
    }
    if (totalPassengers <= 0) {
      setError('Yolcu sayısını gir.');
      return;
    }
    if (!Number.isFinite(priceTry) || priceTry < 0) {
      setError('Geçerli bir ücret gir.');
      return;
    }

    const payload = {
      tripDate: todayIsoDateIstanbul(),
      personnelName: effectivePersonnel,
      boardingStop: start.name,
      alightingStop: end.name,
      offRoute: null,
      women,
      men,
      children,
      priceTry,
    };
    const message = buildBoardingMessage(payload);

    setSaving(true);
    try {
      const res = await fetch('/api/panel/boardings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string; boarding?: BoardingEntry };
      if (!res.ok) throw new Error(json.error ?? 'Kayıt başarısız');

      try {
        await navigator.clipboard.writeText(message);
        setToast('Kaydedildi ve mesaj panoya kopyalandı.');
      } catch {
        setToast(`Kaydedildi.\n\n${message}`);
      }

      if (json.boarding) setRecent((prev) => [json.boarding!, ...prev].slice(0, 8));
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt başarısız');
    } finally {
      setSaving(false);
    }
  };

  const greeting = (() => {
    const greet = greetingForNow(effectivePersonnel);
    const comma = greet.indexOf(',');
    if (comma > 0 && effectivePersonnel) {
      return (
        <p className="text-lg text-neutral-700 sm:text-xl">
          {greet.slice(0, comma)},{' '}
          <span className="font-bold text-neutral-900">
            {effectivePersonnel.split(/\s+/)[0]}
          </span>
        </p>
      );
    }
    return <p className="text-lg text-neutral-700 sm:text-xl">{greet}</p>;
  })();

  return (
    <div className="min-h-screen bg-[#F7F8F7] text-neutral-900">
      <header className="sticky top-0 z-20 bg-[#2E9B45] px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white shadow-md sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            Sıfırla
          </button>
          <p className="text-lg font-black tracking-wide text-[#F5C518] sm:text-xl">Bisicab</p>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
              <HelpCircle className="h-4 w-4" />
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
              <Settings className="h-4 w-4" />
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] lg:gap-8 lg:px-8 lg:py-8">
        <div className="mx-auto w-full max-w-md space-y-5 lg:mx-0 lg:max-w-none">
          <div>
            {greeting}
            {nameLocked ? (
              <div className="mt-2 flex w-full items-center justify-between rounded-3xl bg-white px-4 py-3.5 shadow-sm ring-1 ring-neutral-100">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                    Personel
                  </p>
                  <p className="mt-0.5 text-[15px] font-semibold text-neutral-900">
                    {effectivePersonnel}
                  </p>
                </div>
                <span className="rounded-full bg-[#2E9B45]/10 px-3 py-1 text-xs font-bold text-[#2E9B45]">
                  Girişli
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPicker('personnel')}
                className="mt-2 flex w-full items-center justify-between rounded-3xl bg-white px-4 py-3.5 text-left shadow-sm ring-1 ring-neutral-100"
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                    Personel
                  </p>
                  <p
                    className={cn(
                      'mt-0.5 text-[15px] font-semibold',
                      effectivePersonnel ? 'text-neutral-900' : 'text-neutral-400'
                    )}
                  >
                    {effectivePersonnel ?? 'İsim soyisim seç'}
                  </p>
                </div>
                <span className="rounded-full bg-[#2E9B45]/10 px-3 py-1 text-xs font-bold text-[#2E9B45]">
                  Seç
                </span>
              </button>
            )}
          </div>

          <section>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              Hızlı duraklar
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PANEL_STOPS.filter((s) => s.quick).map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => setQuick(stop.id)}
                  className={cn(
                    'flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-2.5 text-center text-[11px] font-semibold leading-tight shadow-sm ring-1 sm:text-xs',
                    startId === stop.id || endId === stop.id
                      ? 'bg-[#2E9B45] text-white ring-[#2E9B45]'
                      : 'bg-white text-neutral-800 ring-neutral-100'
                  )}
                >
                  <span className="text-base leading-none" aria-hidden>
                    {[...stop.emojis][0]}
                  </span>
                  <span className="line-clamp-2 w-full break-words">{stop.name}</span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              <MapPin className="h-3.5 w-3.5" />
              Güzergah
            </div>
            <div className="relative space-y-2">
              <RouteField
                label="Başlangıç"
                value={start?.name ?? null}
                onClick={() => setPicker('start')}
              />
              <button
                type="button"
                onClick={swapRoute}
                className="absolute left-1/2 top-1/2 z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#2E9B45] shadow-md ring-1 ring-neutral-100"
                aria-label="Durakları değiştir"
              >
                <ArrowUpDown className="h-4 w-4" />
              </button>
              <RouteField
                label="Varış"
                value={end?.name ?? null}
                onClick={() => setPicker('end')}
              />
            </div>
          </section>

          <section className="rounded-[1.75rem] bg-white p-4 shadow-sm ring-1 ring-neutral-100 sm:p-5">
            <div className="mb-1 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                <Users className="h-3.5 w-3.5" />
                Yolcular
              </div>
              <span className="text-sm font-bold tabular-nums text-neutral-500">
                {totalPassengers} / {PANEL_MAX_PASSENGERS}
              </span>
            </div>
            <div className="sm:grid sm:grid-cols-2 sm:gap-x-6">
              <PassengerStepper
                emoji="👨"
                label="Erkek"
                value={men}
                onChange={setMen}
                disabledPlus={remaining <= 0}
              />
              <PassengerStepper
                emoji="👩"
                label="Kadın"
                value={women}
                onChange={setWomen}
                disabledPlus={remaining <= 0}
              />
              <PassengerStepper
                emoji="👦"
                label="Erkek Çocuk"
                value={boys}
                onChange={setBoys}
                disabledPlus={remaining <= 0}
              />
              <PassengerStepper
                emoji="👧"
                label="Kız Çocuk"
                value={girls}
                onChange={setGirls}
                disabledPlus={remaining <= 0}
              />
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              <Banknote className="h-3.5 w-3.5" />
              Ücret
            </div>
            <div className="rounded-[1.75rem] bg-white px-5 py-4 shadow-sm ring-1 ring-neutral-100">
              <div className="flex items-center justify-center gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.01}
                  value={Number.isFinite(priceTry) ? priceTry : ''}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      setPriceTry(NaN);
                      return;
                    }
                    setPriceTry(Number(raw));
                  }}
                  onBlur={() => {
                    if (!Number.isFinite(priceTry) || priceTry < 0) {
                      setPriceTry(PANEL_FARE_TRY);
                    }
                  }}
                  className="w-full max-w-[10rem] bg-transparent text-center text-3xl font-black tracking-tight text-neutral-900 outline-none tabular-nums sm:text-4xl"
                  aria-label="Ücret"
                />
                <span className="text-lg font-bold text-neutral-400">TRY</span>
              </div>
              <p className="mt-1 text-center text-xs text-neutral-400">
                Standart {formatPriceTr(PANEL_FARE_TRY)} — değiştirilebilir
              </p>
            </div>
          </section>

          {error && (
            <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}
          {toast && (
            <div className="flex items-start gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 whitespace-pre-wrap">
              <Check className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="flex-1">{toast}</span>
              <CloseToast onClose={() => setToast(null)} />
            </div>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2E9B45] py-4 text-base font-bold text-white shadow-lg shadow-[#2E9B45]/30 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Sparkles className="h-5 w-5" />
            )}
            Kaydet & Mesajı Kopyala
          </button>
        </div>

        <aside className="mx-auto w-full max-w-md pb-8 lg:mx-0 lg:max-w-none lg:pb-0">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-400">
            Bugünkü kayıtlar
          </p>
          {recent.length === 0 ? (
            <div className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-neutral-400 shadow-sm ring-1 ring-neutral-100">
              Henüz kayıt yok
            </div>
          ) : (
            <ul className="space-y-2 lg:sticky lg:top-20">
              {recent.map((row) => (
                <li
                  key={row.id}
                  className="rounded-2xl bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-neutral-100"
                >
                  <p className="font-bold text-neutral-900">{row.personnelName}</p>
                  <p className="text-neutral-600">
                    {row.boardingStop} → {row.alightingStop}
                  </p>
                  <p className="text-xs text-neutral-400">
                    {row.men}E · {row.women}K · {row.children}Ç · {formatPriceTr(row.priceTry)} ₺
                  </p>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {picker === 'personnel' && !nameLocked && (
        <PanelPicker
          title="Personel"
          label="Personel"
          items={personnelItems}
          selectedId={personnel}
          onSelect={(id) => setPersonnel(id)}
          onClose={() => setPicker(null)}
        />
      )}
      {picker === 'start' && (
        <PanelPicker
          title="Başlangıç"
          label="Başlangıç"
          items={PANEL_STOPS}
          selectedId={startId}
          onSelect={setStartId}
          onClose={() => setPicker(null)}
        />
      )}
      {picker === 'end' && (
        <PanelPicker
          title="Varış"
          label="Varış"
          items={PANEL_STOPS}
          selectedId={endId}
          onSelect={setEndId}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
