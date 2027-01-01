'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { useOptionalDriverIdentity } from '@/components/driver-identity';
import {
  PanelPicker,
  PanelSectionLabel,
  PassengerStepper,
  RouteField,
} from '@/components/panel-picker';
import {
  PANEL_FARE_TRY,
  PANEL_MAX_PASSENGERS,
  PANEL_STOPS,
  plainRoutePath,
  shouldStoreRoutePath,
  stopIdsFromBoarding,
} from '@/lib/panel-stops';
import type { BoardingEntry } from '@/lib/panel-types';
import {
  PANEL_GREEN,
  PANEL_INK,
  PANEL_INK_FAINT,
  PANEL_INK_MUTED,
  PANEL_PRIMARY_SHADOW,
  panelGlass,
} from '@/lib/panel-glass';
import {
  buildBoardingMessage,
  formatPriceTr,
  greetingForNow,
  parsePriceInput,
  todayIsoDateIstanbul,
} from '@/lib/panel-utils';
import { greetingAddressName } from '@/lib/user-restrictions';

type PickerKind = 'personnel' | number | null;

const QUICK_STOPS = PANEL_STOPS.filter((s) => s.quick);

export function PanelClient({ driverNames }: { driverNames: string[] }) {
  const identity = useOptionalDriverIdentity();
  const loggedInName =
    identity?.authenticated && identity.name.trim() ? identity.name.trim() : null;

  const [personnel, setPersonnel] = useState<string | null>(null);
  const [stopIds, setStopIds] = useState<(string | null)[]>([null, null]);
  const [men, setMen] = useState(0);
  const [women, setWomen] = useState(0);
  const [boys, setBoys] = useState(0);
  const [girls, setGirls] = useState(0);
  const [priceInput, setPriceInput] = useState(formatPriceTr(PANEL_FARE_TRY));
  const [picker, setPicker] = useState<PickerKind>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [recent, setRecent] = useState<BoardingEntry[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const stopsRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (loggedInName) {
      setPersonnel(loggedInName);
      setPicker((p) => (p === 'personnel' ? null : p));
    } else {
      setPersonnel(null);
    }
  }, [loggedInName]);

  /** Tek sıra: tıkla = seç. Sürükleme ancak eşik aşılınca başlar (tıklamayı yemez). */
  useEffect(() => {
    const el = stopsRailRef.current;
    if (!el) return;

    const DRAG_GAIN = 1.9;
    const CLICK_SLOP = 12;
    let pointerId: number | null = null;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startScroll = 0;
    let lastX = 0;
    let lastT = 0;
    let velocity = 0;
    let raf = 0;
    let suppressClick = false;

    const stopMomentum = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const runMomentum = () => {
      if (Math.abs(velocity) < 0.35) {
        raf = 0;
        return;
      }
      el.scrollLeft += velocity;
      velocity *= 0.92;
      raf = requestAnimationFrame(runMomentum);
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (dx === 0) return;
      e.preventDefault();
      stopMomentum();
      el.scrollLeft += dx * 1.25;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      stopMomentum();
      pointerId = e.pointerId;
      dragging = false;
      moved = false;
      suppressClick = false;
      startX = e.clientX;
      lastX = e.clientX;
      lastT = performance.now();
      startScroll = el.scrollLeft;
      velocity = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (pointerId === null || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      if (!dragging) {
        if (Math.abs(dx) <= CLICK_SLOP) return;
        dragging = true;
        moved = true;
        suppressClick = true;
        el.setPointerCapture(e.pointerId);
        el.classList.add('!cursor-grabbing');
      }
      const now = performance.now();
      el.scrollLeft = startScroll - dx * DRAG_GAIN;
      const dt = Math.max(8, now - lastT);
      velocity = ((lastX - e.clientX) * DRAG_GAIN * 16) / dt;
      lastX = e.clientX;
      lastT = now;
    };

    const endDrag = (e: PointerEvent) => {
      if (pointerId === null || e.pointerId !== pointerId) return;
      if (dragging) {
        el.classList.remove('!cursor-grabbing');
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
          /* already released */
        }
        if (moved && Math.abs(velocity) > 0.5) {
          raf = requestAnimationFrame(runMomentum);
        }
      }
      pointerId = null;
      dragging = false;
    };

    const onClickCapture = (e: Event) => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
      suppressClick = false;
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('click', onClickCapture, true);

    return () => {
      stopMomentum();
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', endDrag);
      el.removeEventListener('pointercancel', endDrag);
      el.removeEventListener('click', onClickCapture, true);
    };
  }, []);

  const effectivePersonnel = loggedInName ?? personnel;
  const nameLocked = Boolean(loggedInName);

  const resolvedStops = stopIds.map((id) => PANEL_STOPS.find((s) => s.id === id) ?? null);
  const filledStops = resolvedStops.filter(Boolean);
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

  const reset = (opts?: { clearPersonnel?: boolean }) => {
    setStopIds([null, null]);
    setMen(0);
    setWomen(0);
    setBoys(0);
    setGirls(0);
    setPriceInput(formatPriceTr(PANEL_FARE_TRY));
    setError('');
    setEditingId(null);
    if (opts?.clearPersonnel && !nameLocked) setPersonnel(null);
  };

  const startEdit = (row: BoardingEntry) => {
    if (!effectivePersonnel || row.personnelName.trim() !== effectivePersonnel.trim()) {
      setError('Sadece kendi kaydını düzenleyebilirsin.');
      return;
    }
    const ids = stopIdsFromBoarding(row);
    setEditingId(row.id);
    setPersonnel(row.personnelName);
    setStopIds(ids.length >= 2 ? ids : [null, null]);
    setMen(row.men);
    setWomen(row.women);
    setBoys(row.children);
    setGirls(0);
    setPriceInput(formatPriceTr(row.priceTry));
    setError('');
    setToast(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setQuick = (id: string) => {
    setStopIds((prev) => {
      // Aynı durak birden fazla kez seçilebilir (ör. Liman → … → Liman)
      const next = [...prev];
      const empty = next.findIndex((x) => !x);
      if (empty >= 0) {
        next[empty] = id;
        return next;
      }
      return [...next, id];
    });
  };

  const addStop = () => setStopIds((prev) => [...prev, null]);

  const removeStop = (index: number) => {
    setStopIds((prev) => {
      if (prev.length <= 2) return prev;
      return prev.filter((_, i) => i !== index);
    });
  };

  const setStopAt = (index: number, id: string) => {
    setStopIds((prev) => {
      const next = [...prev];
      next[index] = id;
      return next;
    });
  };

  const handleSave = async () => {
    setError('');
    setToast(null);
    if (!effectivePersonnel) {
      setError('Listeden adını seç.');
      setPicker('personnel');
      return;
    }
    if (filledStops.length < 2 || stopIds.some((id) => !id)) {
      setError('En az başlangıç ve varış seç; boş durak bırakma.');
      return;
    }
    // Biniş ve iniş aynı durak olabilir (gidiş-dönüş / tur).
    const names = filledStops.map((s) => s!.name);
    if (totalPassengers <= 0) {
      setError('Yolcu sayısını gir.');
      return;
    }
    const priceTry = parsePriceInput(priceInput);
    if (priceTry === null) {
      setError('Geçerli bir ücret gir (ör. 150 veya 172,25).');
      return;
    }

    const boardingStop = names[0]!;
    const alightingStop = names[names.length - 1]!;
    const viaStops = names.slice(1, -1);
    const offRoute = shouldStoreRoutePath(names) ? plainRoutePath(names) : null;

    const payload = {
      tripDate: todayIsoDateIstanbul(),
      personnelName: effectivePersonnel,
      boardingStop,
      alightingStop,
      viaStops,
      offRoute,
      women,
      men,
      children,
      priceTry,
    };
    const message = buildBoardingMessage(payload);

    setSaving(true);
    try {
      const res = await fetch('/api/panel/boardings', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
      });
      const json = (await res.json()) as { error?: string; boarding?: BoardingEntry };
      if (!res.ok) throw new Error(json.error ?? (editingId ? 'Güncelleme başarısız' : 'Kayıt başarısız'));

      try {
        await navigator.clipboard.writeText(message);
        setToast(
          editingId
            ? 'Güncellendi ve mesaj panoya kopyalandı.'
            : 'Kaydedildi ve mesaj panoya kopyalandı.'
        );
      } catch {
        setToast(`${editingId ? 'Güncellendi' : 'Kaydedildi'}.\n\n${message}`);
      }

      if (json.boarding) {
        setRecent((prev) => {
          const without = prev.filter((r) => r.id !== json.boarding!.id);
          return [json.boarding!, ...without].slice(0, 8);
        });
      } else {
        void loadRecent();
      }
      setPicker(null);
      reset();
      window.setTimeout(() => setToast(null), 2200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt başarısız');
    } finally {
      setSaving(false);
    }
  };

  const greetingText = greetingForNow(effectivePersonnel);
  const greetingComma = greetingText.indexOf(',');
  const salutation =
    greetingComma > 0 ? greetingText.slice(0, greetingComma + 1) : greetingText;
  const firstName = greetingAddressName(effectivePersonnel);

  const stopLabel = (index: number) => {
    if (index === 0) return 'Başlangıç';
    if (index === stopIds.length - 1) return 'Varış';
    return `Durak ${index}`;
  };

  const passengerEmojis: string[] = [];
  for (let i = 0; i < men; i++) passengerEmojis.push('👨');
  for (let i = 0; i < women; i++) passengerEmojis.push('👩');
  for (let i = 0; i < boys; i++) passengerEmojis.push('👦');
  for (let i = 0; i < girls; i++) passengerEmojis.push('👧');

  return (
    <AppShell
      variant="glass"
      title={
        <>
          <span className="border-b-2 border-brand">Bisi</span>cab
        </>
      }
    >
      <div className="space-y-3.5 pb-6">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-light tracking-tight" style={{ color: PANEL_INK }}>
            {salutation}
          </span>
          {firstName && (
            <span className="text-2xl font-black tracking-tight" style={{ color: PANEL_INK }}>
              {firstName}
            </span>
          )}
        </div>

        {nameLocked ? (
          <div
            className="flex items-center justify-between border border-border px-4 py-3.5"
            style={panelGlass({ green: true })}
          >
            <div>
              <p
                className="text-[10px] font-extrabold uppercase tracking-[0.06em]"
                style={{ color: PANEL_GREEN }}
              >
                Personel
              </p>
              <p className="mt-0.5 text-[15px] font-extrabold" style={{ color: PANEL_INK }}>
                {effectivePersonnel}
              </p>
            </div>
            <span
              className="rounded-full px-3 py-1 text-[11px] font-extrabold"
              style={{
                background: 'rgba(77,175,81,0.12)',
                color: PANEL_GREEN,
                border: '0.5px solid rgba(77,175,81,0.22)',
              }}
            >
              Girişli
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPicker('personnel')}
            className="flex w-full items-center justify-between border border-border px-4 py-3.5 text-left transition active:scale-[0.99]"
            style={panelGlass({ green: Boolean(effectivePersonnel) })}
          >
            <div>
              <p
                className="text-[10px] font-extrabold uppercase tracking-[0.06em]"
                style={{ color: effectivePersonnel ? PANEL_GREEN : PANEL_INK_MUTED }}
              >
                Personel
              </p>
              <p
                className="mt-0.5 text-[15px] font-extrabold"
                style={{ color: effectivePersonnel ? PANEL_INK : PANEL_INK_FAINT }}
              >
                {effectivePersonnel ?? 'İsim soyisim seç'}
              </p>
            </div>
            <span
              className="rounded-full px-3 py-1 text-[11px] font-extrabold"
              style={{
                background: 'rgba(77,175,81,0.12)',
                color: PANEL_GREEN,
              }}
            >
              Seç
            </span>
          </button>
        )}

        {QUICK_STOPS.length > 0 && (
          <section>
            <PanelSectionLabel icon={<span className="text-[11px]">⚡</span>} text="Hızlı Duraklar" />
            <div className="flex gap-2">
              {QUICK_STOPS.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => setQuick(stop.id)}
                  className="flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-extrabold transition active:scale-95"
                  style={panelGlass({ green: stopIds.includes(stop.id) })}
                >
                  <span className="text-[1.2rem] leading-none">{[...stop.emojis][0]}</span>
                  <span className="line-clamp-1 px-1 text-center" style={{ color: PANEL_INK }}>
                    {stop.name}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="mb-2 flex items-end justify-between gap-3">
            <PanelSectionLabel icon={<MapPin size={12} strokeWidth={2.5} />} text="Duraklar" />
            <span
              className="mb-2 rounded-full px-2.5 py-1 text-[10px] font-extrabold"
              style={{ background: 'rgba(77,175,81,0.10)', color: PANEL_GREEN }}
            >
              {PANEL_STOPS.length}
            </span>
          </div>
          <div
            ref={stopsRailRef}
            className="cursor-grab overflow-x-auto overscroll-x-contain touch-pan-x pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ WebkitOverflowScrolling: 'touch' }}
            aria-label="Tüm duraklar"
          >
            <div className="flex w-max gap-2 pb-1">
              {PANEL_STOPS.map((stop) => {
                const occurrences = stopIds
                  .map((x, i) => (x === stop.id ? i + 1 : null))
                  .filter((n): n is number => n != null);
                const active = occurrences.length > 0;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => setQuick(stop.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2.5 text-left text-[13px] font-extrabold transition active:scale-[0.97]"
                    style={{
                      ...panelGlass({ green: active }),
                      color: active ? PANEL_GREEN : PANEL_INK,
                    }}
                  >
                    <span className="text-base leading-none" aria-hidden>
                      {[...stop.emojis][0]}
                    </span>
                    <span className="whitespace-nowrap">{stop.name}</span>
                    {active && (
                      <span
                        className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-black text-white"
                        style={{ background: PANEL_GREEN }}
                      >
                        {occurrences.join('·')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <PanelSectionLabel icon={<MapPin size={12} strokeWidth={2.5} />} text="Güzergah" />
            <span
              className="mb-2 text-xs font-extrabold tabular-nums"
              style={{ color: filledStops.length ? PANEL_GREEN : PANEL_INK_FAINT }}
            >
              {filledStops.length} durak
            </span>
          </div>
          <div className="flex flex-col gap-1">
            {stopIds.map((id, index) => {
              const stop = PANEL_STOPS.find((s) => s.id === id) ?? null;
              const isMid = index > 0 && index < stopIds.length - 1;
              return (
                <div key={`stop-${index}`} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <RouteField
                      label={stopLabel(index)}
                      value={stop?.name ?? null}
                      onClick={() => setPicker(index)}
                    />
                  </div>
                  {isMid && (
                    <button
                      type="button"
                      onClick={() => removeStop(index)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                      style={{ ...panelGlass(), color: '#FF3B30' }}
                      aria-label="Durağı kaldır"
                    >
                      <X size={15} strokeWidth={2.75} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={addStop}
            className="mt-2 inline-flex items-center gap-1.5 py-1 text-[13px] font-extrabold"
            style={{ color: PANEL_GREEN }}
          >
            <Plus size={14} strokeWidth={2.75} />
            Durak Ekle
          </button>
        </section>

        <section>
          <div className="mb-2.5 flex items-baseline justify-between px-0.5">
            <PanelSectionLabel icon={<span className="text-xs">👥</span>} text="Yolcular" />
            <span
              className="text-[13px] font-extrabold tabular-nums"
              style={{ color: totalPassengers > 0 ? PANEL_GREEN : PANEL_INK_FAINT }}
            >
              {totalPassengers} / {PANEL_MAX_PASSENGERS}
            </span>
          </div>
          <div
            className="overflow-hidden border border-border"
            style={panelGlass({ green: totalPassengers > 0 })}
          >
            <PassengerStepper
              emoji="👨"
              label="Erkek"
              value={men}
              onChange={setMen}
              disabledPlus={remaining <= 0}
              showDivider
            />
            <PassengerStepper
              emoji="👩"
              label="Kadın"
              value={women}
              onChange={setWomen}
              disabledPlus={remaining <= 0}
              showDivider
            />
            <PassengerStepper
              emoji="👦"
              label="Erkek Çocuk"
              value={boys}
              onChange={setBoys}
              disabledPlus={remaining <= 0}
              showDivider
            />
            <PassengerStepper
              emoji="👧"
              label="Kız Çocuk"
              value={girls}
              onChange={setGirls}
              disabledPlus={remaining <= 0}
            />
          </div>
          {passengerEmojis.length > 0 && (
            <div className="mt-3 flex justify-center gap-1.5">
              {passengerEmojis.map((em, i) => (
                <span key={`${em}-${i}`} className="text-[2rem] leading-none">
                  {em}
                </span>
              ))}
            </div>
          )}
        </section>

        <section>
          <PanelSectionLabel icon={<span className="text-[11px]">💴</span>} text="Ücret" />
          <div
            className="flex min-h-[66px] items-center rounded-full pl-6 pr-5"
            style={panelGlass()}
          >
            <input
              type="text"
              inputMode="decimal"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              onBlur={() => {
                const n = parsePriceInput(priceInput);
                setPriceInput(formatPriceTr(n ?? PANEL_FARE_TRY));
              }}
              className="w-full max-w-[11rem] bg-transparent text-[28px] font-black tracking-tight outline-none tabular-nums"
              style={{ color: PANEL_INK, caretColor: PANEL_GREEN }}
              aria-label="Ücret"
              placeholder="150,00"
            />
            <span className="shrink-0 text-base font-bold" style={{ color: PANEL_INK_MUTED }}>
              TRY
            </span>
          </div>
        </section>

        {error && (
          <div
            className="border border-border px-4 py-3 text-sm font-bold text-red-600"
            style={{
              background: 'rgba(255,59,48,0.08)',
              border: '0.5px solid rgba(255,59,48,0.18)',
            }}
          >
            {error}
          </div>
        )}

        {editingId && (
          <div
            className="flex items-center justify-between gap-3 border border-border px-4 py-3"
            style={{
              background: 'rgba(77,175,81,0.10)',
              border: '0.5px solid rgba(77,175,81,0.22)',
            }}
          >
            <p className="text-sm font-extrabold" style={{ color: PANEL_GREEN }}>
              Kayıt düzenleniyor
            </p>
            <button
              type="button"
              onClick={() => reset()}
              className="text-xs font-bold underline"
              style={{ color: PANEL_INK_MUTED }}
            >
              Vazgeç
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="flex h-[60px] w-full items-center justify-center gap-2.5 rounded-full text-[17px] font-extrabold text-white transition active:scale-[0.97] disabled:opacity-60"
          style={{ background: PANEL_GREEN, boxShadow: PANEL_PRIMARY_SHADOW }}
        >
          {saving ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : editingId ? (
            <Pencil className="h-5 w-5" strokeWidth={2.5} />
          ) : (
            <Sparkles className="h-5 w-5" strokeWidth={2.5} />
          )}
          {editingId ? 'Güncelle & Mesajı Kopyala' : 'Kaydet & Mesajı Kopyala'}
        </button>

        <section className="pt-2">
          <PanelSectionLabel icon={<span className="text-[11px]">📋</span>} text="Bugünkü kayıtlar" />
          {recent.length === 0 ? (
            <div
              className="border border-border px-4 py-8 text-center text-sm font-semibold"
              style={{ ...panelGlass(), color: PANEL_INK_FAINT }}
            >
              Henüz kayıt yok
            </div>
          ) : (
            <ul className="space-y-2">
              {recent.map((row) => {
                const mine =
                  Boolean(effectivePersonnel) &&
                  row.personnelName.trim() === effectivePersonnel!.trim();
                const editingThis = editingId === row.id;
                return (
                  <li
                    key={row.id}
                    className="border border-border px-4 py-3 text-sm"
                    style={panelGlass({ green: editingThis })}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold" style={{ color: PANEL_INK }}>
                          {row.personnelName}
                        </p>
                        <p className="font-semibold" style={{ color: PANEL_INK_MUTED }}>
                          {row.offRoute?.includes(' - ')
                            ? row.offRoute
                            : `${row.boardingStop} → ${row.alightingStop}`}
                        </p>
                        <p className="text-xs font-semibold" style={{ color: PANEL_INK_FAINT }}>
                          {row.men}E · {row.women}K · {row.children}Ç · {formatPriceTr(row.priceTry)} ₺
                        </p>
                      </div>
                      {mine && (
                        <button
                          type="button"
                          onClick={() => startEdit(row)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold transition active:scale-95"
                          style={{
                            background: editingThis ? PANEL_GREEN : 'rgba(77,175,81,0.12)',
                            color: editingThis ? '#fff' : PANEL_GREEN,
                          }}
                        >
                          <Pencil size={12} strokeWidth={2.75} />
                          {editingThis ? 'Düzenleniyor' : 'Düzenle'}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {toast && (
        <div
          className="pointer-events-none fixed bottom-[max(28px,calc(env(safe-area-inset-bottom)+5.5rem))] left-1/2 z-[60] flex max-w-[calc(100vw-40px)] -translate-x-1/2 items-start gap-2.5 rounded-full px-5 py-3.5 md:bottom-8"
          style={{
            background: 'rgba(55,148,59,0.94)',
            backdropFilter: 'blur(40px) saturate(200%)',
            WebkitBackdropFilter: 'blur(40px) saturate(200%)',
            border: '0.5px solid rgba(255,255,255,0.22)',
            boxShadow: PANEL_PRIMARY_SHADOW,
            minWidth: 260,
          }}
        >
          <div className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-white/22">
            <Check size={13} strokeWidth={3} color="#FFF" />
          </div>
          <div className="min-w-0 flex-1 whitespace-pre-wrap text-sm font-extrabold text-white">
            {toast}
            <p className="mt-0.5 text-xs font-semibold text-white/82">
              WhatsApp&apos;a yapıştırabilirsin.
            </p>
          </div>
        </div>
      )}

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
      {typeof picker === 'number' && (
        <PanelPicker
          title={stopLabel(picker)}
          label={stopLabel(picker)}
          items={PANEL_STOPS}
          selectedId={stopIds[picker] ?? null}
          onSelect={(id) => setStopAt(picker, id)}
          onClose={() => setPicker(null)}
        />
      )}
    </AppShell>
  );
}
