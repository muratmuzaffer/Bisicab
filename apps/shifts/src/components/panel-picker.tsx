'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import type { PanelStop } from '@/lib/panel-stops';
import { cn } from '@/lib/utils';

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
  const [focusId, setFocusId] = useState(selectedId ?? items[0]?.id ?? null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setFocusId(selectedId ?? items[0]?.id ?? null);
  }, [selectedId, items]);

  useEffect(() => {
    if (!focusId || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-id="${focusId}"]`);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [focusId]);

  const focused = items.find((i) => i.id === focusId) ?? items[0];

  const pick = (id: string) => {
    onSelect(id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/40 sm:items-center sm:p-6">
      <div className="flex h-full w-full max-w-lg flex-col bg-white sm:h-[min(720px,90vh)] sm:rounded-3xl sm:shadow-2xl">
        <div className="flex items-start gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
          <button
            type="button"
            onClick={onClose}
            className="mt-1 flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-md ring-1 ring-black/5"
            aria-label="Geri"
          >
            <ChevronLeft className="h-5 w-5 text-neutral-700" />
          </button>
          <div className="min-w-0 flex-1 pt-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-400">
              {label}
            </p>
            <h2 className="truncate text-2xl font-black text-neutral-900">
              {focused?.name ?? title}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-400">Dokunarak seç</p>
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-12 bg-gradient-to-b from-white to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-12 bg-gradient-to-t from-white to-transparent" />
          <div
            ref={listRef}
            className="h-full space-y-2.5 overflow-y-auto px-4 py-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-5"
          >
            {items.map((item) => {
              const active = item.id === focusId;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-id={item.id}
                  onClick={() => pick(item.id)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-full px-4 py-3.5 text-left transition active:scale-[0.98]',
                    active
                      ? 'bg-white text-[#2E9B45] shadow-[0_8px_28px_rgba(46,155,69,0.28)] ring-2 ring-[#2E9B45]/40'
                      : 'bg-white/80 text-neutral-500 opacity-45 ring-1 ring-neutral-100 hover:opacity-80'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                      active ? 'border-[#2E9B45]' : 'border-neutral-300'
                    )}
                  >
                    {active && <span className="h-2.5 w-2.5 rounded-full bg-[#2E9B45]" />}
                  </span>
                  {item.emojis && <span className="text-base leading-none">{item.emojis}</span>}
                  <span className={cn('text-[15px]', active ? 'font-bold' : 'font-semibold')}>
                    {item.name}
                  </span>
                </button>
              );
            })}
          </div>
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
}: {
  emoji: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  disabledPlus?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <div className="flex items-center gap-3">
        <span className="text-2xl leading-none">{emoji}</span>
        <span className="text-[15px] font-semibold text-neutral-800">{label}</span>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value <= 0}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-5 text-center text-base font-bold tabular-nums text-neutral-900">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          disabled={disabledPlus}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2E9B45] text-white disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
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
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-3xl bg-white px-4 py-3.5 text-left shadow-sm ring-1 ring-neutral-100"
    >
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
          {label}
        </p>
        <p
          className={cn(
            'mt-0.5 text-[15px] font-semibold',
            value ? 'text-neutral-900' : 'text-neutral-400'
          )}
        >
          {value ?? 'Seçiniz'}
        </p>
      </div>
      <ChevronRight className="h-5 w-5 text-neutral-300" />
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
