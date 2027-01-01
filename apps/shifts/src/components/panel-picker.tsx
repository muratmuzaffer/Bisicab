'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import type { PanelStop } from '@/lib/panel-stops';
import {
  PANEL_GREEN,
  PANEL_INK,
  PANEL_INK_FAINT,
  PANEL_INK_MUTED,
  PANEL_PAGE_BG,
  PANEL_PRIMARY_SHADOW,
  panelGlass,
  panelGlassPill,
} from '@/lib/panel-glass';
import { cn } from '@/lib/utils';

const ITEM_H = 72;

export function PanelPicker({
  title,
  label,
  items,
  selectedId,
  onSelect,
  onClose,
}: {
  title: string;
  label: string;
  items: Array<{ id: string; name: string; emojis?: string }>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const initialIdx = Math.max(
    0,
    items.findIndex((i) => i.id === (selectedId ?? items[0]?.id))
  );
  const [activeIdx, setActiveIdx] = useState(initialIdx >= 0 ? initialIdx : 0);
  const [spacerH, setSpacerH] = useState(300);
  const [didInit, setDidInit] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const idx = Math.max(
      0,
      items.findIndex((i) => i.id === (selectedId ?? items[0]?.id))
    );
    setActiveIdx(idx >= 0 ? idx : 0);
  }, [selectedId, items]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setSpacerH(Math.max(40, el.clientHeight / 2 - ITEM_H / 2));
    setDidInit(true);
  }, []);

  useEffect(() => {
    if (!didInit || !scrollRef.current) return;
    scrollRef.current.scrollTop = activeIdx * ITEM_H;
    // only snap on open / init
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [didInit]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / ITEM_H);
    setActiveIdx(Math.max(0, Math.min(items.length - 1, idx)));
  }, [items.length]);

  const scrollTo = useCallback((idx: number) => {
    scrollRef.current?.scrollTo({ top: idx * ITEM_H, behavior: 'smooth' });
    setActiveIdx(idx);
  }, []);

  const focused = items[activeIdx] ?? items[0];
  const confirm = () => {
    if (!focused) return;
    onSelect(focused.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/25 sm:items-center sm:p-6">
      <div
        className="flex h-full w-full max-w-md flex-col overflow-hidden sm:h-[min(720px,90vh)] "
        style={{ background: PANEL_PAGE_BG }}
      >
        <style>{`
          .panel-lp-scroll::-webkit-scrollbar { display: none; }
        `}</style>

        <header
          className="relative z-20 flex shrink-0 items-center gap-3 px-5 py-3.5"
          style={{
            background: '#FFFFFF',
            backdropFilter: 'blur(36px) saturate(200%) brightness(1.01)',
            WebkitBackdropFilter: 'blur(36px) saturate(200%) brightness(1.01)',
            borderBottom: '0.5px solid rgba(255,255,255,0.65)',
            boxShadow: '0 0 0 0.5px rgba(0,0,0,0.04), inset 0 -0.5px 0 rgba(0,0,0,0.05)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Geri"
            className="flex h-10 w-10 shrink-0 items-center justify-center "
            style={panelGlass()}
          >
            <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={2.75} color={PANEL_INK} />
          </button>
          <div className="min-w-0 flex-1">
            <p
              className="mb-0.5 text-[10px] font-extrabold uppercase tracking-[0.07em]"
              style={{ color: PANEL_INK_MUTED }}
            >
              {label}
            </p>
            <h2
              className="truncate text-lg font-black tracking-tight"
              style={{ color: PANEL_INK }}
            >
              {focused?.name ?? title}
            </h2>
          </div>
          {focused?.id === selectedId && (
            <div
              className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1"
              style={{
                background: 'rgba(77,175,81,0.10)',
                border: '0.5px solid rgba(77,175,81,0.22)',
              }}
            >
              <Check size={11} strokeWidth={3} color={PANEL_GREEN} />
              <span className="text-[11px] font-extrabold" style={{ color: PANEL_GREEN }}>
                Seçili
              </span>
            </div>
          )}
        </header>

        <div ref={containerRef} className="relative min-h-0 flex-1 overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 z-[2]"
            style={{
              top: '50%',
              transform: 'translateY(-50%)',
              height: ITEM_H,
              background:
                'linear-gradient(to right, transparent 0%, rgba(255,255,255,0.055) 20%, rgba(255,255,255,0.055) 80%, transparent 100%)',
              borderTop: '0.5px solid rgba(77,175,81,0.10)',
              borderBottom: '0.5px solid rgba(77,175,81,0.10)',
            }}
          />

          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="panel-lp-scroll absolute inset-0 z-[3] overflow-y-scroll"
            style={{
              scrollSnapType: 'y mandatory',
              WebkitOverflowScrolling: 'touch',
              scrollbarWidth: 'none',
            }}
          >
            <div style={{ height: spacerH }} />
            {items.map((item, idx) => {
              const dist = Math.abs(idx - activeIdx);
              const isActive = idx === activeIdx;
              const scale = isActive ? 1 : dist === 1 ? 0.875 : dist === 2 ? 0.76 : 0.64;
              const opacity =
                isActive ? 1 : dist === 1 ? 0.68 : dist === 2 ? 0.4 : dist === 3 ? 0.22 : 0.11;
              const emojiChars = item.emojis ? [...item.emojis].slice(0, 3) : [];

              return (
                <div
                  key={item.id}
                  style={{
                    height: ITEM_H,
                    scrollSnapAlign: 'center',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 24px',
                  }}
                  onClick={() => (isActive ? confirm() : scrollTo(idx))}
                >
                  <div
                    style={{
                      ...panelGlassPill(isActive),
                      borderRadius: 999,
                      padding: isActive ? '11px 22px' : '8px 15px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      transform: `scale(${scale})`,
                      opacity,
                      transition:
                        'transform 0.36s cubic-bezier(0.34,1.56,0.64,1), opacity 0.28s ease, padding 0.28s ease',
                      cursor: 'pointer',
                      maxWidth: 340,
                      width: '100%',
                    }}
                  >
                    <div
                      style={{
                        width: isActive ? 11 : 7,
                        height: isActive ? 11 : 7,
                        borderRadius: '50%',
                        background: isActive ? PANEL_GREEN : 'rgba(0,0,0,0.22)',
                        flexShrink: 0,
                        boxShadow: isActive
                          ? '0 0 0 3px rgba(77,175,81,0.18), 0 0 0 6px rgba(77,175,81,0.06)'
                          : 'none',
                        transition: 'all 0.36s cubic-bezier(0.34,1.56,0.64,1)',
                      }}
                    />
                    {emojiChars.length > 0 && (
                      <span
                        aria-hidden
                        className="inline-flex shrink-0 gap-0.5 leading-none"
                        style={{ fontSize: isActive ? 14 : 11 }}
                      >
                        {emojiChars.map((e, i) => (
                          <span key={i}>{e}</span>
                        ))}
                      </span>
                    )}
                    <span
                      className="min-w-0 flex-1 truncate"
                      style={{
                        fontSize: isActive ? 18 : 14,
                        fontWeight: isActive ? 900 : 700,
                        color: isActive ? PANEL_GREEN : PANEL_INK,
                        letterSpacing: isActive ? '-0.015em' : '-0.005em',
                        transition: 'font-size 0.28s ease, color 0.28s ease',
                      }}
                    >
                      {item.name}
                    </span>
                    {item.id === selectedId && !isActive && (
                      <Check size={12} strokeWidth={3} color={PANEL_GREEN} className="shrink-0 opacity-50" />
                    )}
                  </div>
                </div>
              );
            })}
            <div style={{ height: spacerH }} />
          </div>

          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-[4] h-[72px]"
            style={{
              background: `linear-gradient(to bottom, ${PANEL_PAGE_BG} 0%, transparent 100%)`,
            }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-[72px]"
            style={{
              background: `linear-gradient(to top, ${PANEL_PAGE_BG} 0%, transparent 100%)`,
            }}
          />
        </div>

        <div
          className="relative z-20 shrink-0 px-5 pt-3.5"
          style={{
            paddingBottom: 'max(22px, env(safe-area-inset-bottom))',
            background: '#FFFFFF',
            boxShadow: '0 0 0 0.5px rgba(0,0,0,0.04), inset 0 0.5px 0 rgba(255,255,255,0.88)',
          }}
        >
          <button
            type="button"
            onClick={confirm}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full text-base font-extrabold text-white"
            style={{ background: PANEL_GREEN, boxShadow: PANEL_PRIMARY_SHADOW }}
          >
            <Check size={17} strokeWidth={2.75} />
            {focused?.name ?? title} Seç
          </button>
        </div>
      </div>
    </div>
  );
}

export function PassengerStepper({
  emoji,
  label,
  value,
  onChange,
  disabledPlus,
  showDivider,
}: {
  emoji: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  disabledPlus?: boolean;
  showDivider?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center gap-3 px-4 py-[11px]">
        <span className="w-7 shrink-0 text-center text-[1.375rem] leading-none">{emoji}</span>
        <span
          className="flex-1 text-[15px] font-extrabold tracking-tight"
          style={{ color: PANEL_INK }}
        >
          {label}
        </span>
        <div className="flex items-center gap-3.5">
          <CircleBtn
            minus
            disabled={value <= 0}
            ariaLabel={`${label} azalt`}
            onClick={() => onChange(Math.max(0, value - 1))}
          />
          <span
            className="w-[22px] text-center text-xl font-black tabular-nums transition-colors"
            style={{ color: value > 0 ? PANEL_INK : PANEL_INK_FAINT }}
          >
            {value}
          </span>
          <CircleBtn
            disabled={Boolean(disabledPlus)}
            ariaLabel={`${label} arttır`}
            onClick={() => onChange(value + 1)}
          />
        </div>
      </div>
      {showDivider && (
        <div
          className="h-px"
          style={{
            background: 'rgba(60,60,67,0.065)',
            marginLeft: 56,
            marginRight: 16,
          }}
        />
      )}
    </div>
  );
}

function CircleBtn({
  onClick,
  disabled,
  ariaLabel,
  minus,
}: {
  onClick: () => void;
  disabled: boolean;
  ariaLabel: string;
  minus?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-90 disabled:cursor-not-allowed"
      style={{
        background: disabled ? 'rgba(120,120,128,0.10)' : PANEL_GREEN,
        color: disabled ? PANEL_INK_FAINT : '#FFF',
        boxShadow: disabled
          ? 'none'
          : '0 0 0 0.5px rgba(0,0,0,0.07), 0 2px 8px rgba(77,175,81,0.26), inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -0.5px 0 rgba(0,0,0,0.10)',
      }}
    >
      {minus ? <Minus size={17} strokeWidth={2.75} /> : <Plus size={17} strokeWidth={2.75} />}
    </button>
  );
}

export function RouteField({
  label,
  value,
  onClick,
}: {
  label: string;
  value: string | null;
  onClick: () => void;
}) {
  const filled = Boolean(value?.trim());
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[60px] w-full items-center gap-3 rounded-full px-5 py-3 text-left transition active:scale-[0.985]"
      style={panelGlass({ green: filled })}
    >
      <div className="min-w-0 flex-1">
        <p
          className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.06em]"
          style={{ color: filled ? PANEL_GREEN : PANEL_INK_MUTED }}
        >
          {label}
        </p>
        <p
          className={cn('truncate text-[17px]', filled ? 'font-extrabold' : 'font-bold')}
          style={{ color: filled ? PANEL_INK : PANEL_INK_FAINT }}
        >
          {value ?? 'Seçiniz'}
        </p>
      </div>
      <ChevronRight
        size={17}
        strokeWidth={2.75}
        color={filled ? PANEL_GREEN : PANEL_INK_FAINT}
        className="shrink-0"
      />
    </button>
  );
}

export type { PanelStop };

export function CloseToast({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" onClick={onClose} className="rounded-full p-1 hover:bg-black/5">
      <X className="h-4 w-4" />
    </button>
  );
}

export function PanelSectionLabel({
  icon,
  text,
}: {
  icon: ReactNode;
  text: string;
}) {
  return (
    <div className="mb-2 flex items-center gap-1.5 px-0.5">
      <span className="flex" style={{ color: PANEL_INK_MUTED }}>
        {icon}
      </span>
      <span
        className="text-[11px] font-extrabold uppercase tracking-[0.04em]"
        style={{ color: PANEL_INK_MUTED }}
      >
        {text}
      </span>
    </div>
  );
}
