'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Minus, Plus, RotateCcw, X } from 'lucide-react';

const OUTPUT_SIZE = 512;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

type Point = { x: number; y: number };

export function AvatarCropper({
  imageUrl,
  onCancel,
  onConfirm,
  busy,
}: {
  imageUrl: string;
  onCancel: () => void;
  onConfirm: (file: File) => void | Promise<void>;
  busy?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origin: Point } | null>(null);

  const [natural, setNatural] = useState<Point | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [stageSize, setStageSize] = useState(280);
  const [error, setError] = useState('');

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setNatural({ x: img.naturalWidth, y: img.naturalHeight });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.onerror = () => setError('Görsel yüklenemedi');
    img.src = imageUrl;
  }, [imageUrl]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth || 280;
      setStageSize(Math.min(w, 320));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  const coverScale = natural
    ? Math.max(stageSize / natural.x, stageSize / natural.y)
    : 1;
  const displayW = natural ? natural.x * coverScale * zoom : 0;
  const displayH = natural ? natural.y * coverScale * zoom : 0;

  const clampOffset = useCallback(
    (next: Point, nextZoom = zoom): Point => {
      if (!natural) return next;
      const scale = Math.max(stageSize / natural.x, stageSize / natural.y) * nextZoom;
      const w = natural.x * scale;
      const h = natural.y * scale;
      const maxX = Math.max(0, (w - stageSize) / 2);
      const maxY = Math.max(0, (h - stageSize) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, next.x)),
        y: Math.min(maxY, Math.max(-maxY, next.y)),
      };
    },
    [natural, stageSize, zoom]
  );

  const setZoomClamped = (value: number) => {
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
    setZoom(next);
    setOffset((prev) => clampOffset(prev, next));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (busy) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origin: offset,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    setOffset(
      clampOffset({
        x: drag.origin.x + (e.clientX - drag.startX),
        y: drag.origin.y + (e.clientY - drag.startY),
      })
    );
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const exportCrop = async () => {
    const img = imgRef.current;
    if (!img || !natural) return;
    setError('');

    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Kırpma desteklenmiyor');
      return;
    }

    // Displayed image rect relative to crop circle center
    const scale = coverScale * zoom;
    const left = stageSize / 2 + offset.x - displayW / 2;
    const top = stageSize / 2 + offset.y - displayH / 2;

    // Map crop circle (0..stageSize) back into source pixels
    const srcX = (0 - left) / scale;
    const srcY = (0 - top) / scale;
    const srcSize = stageSize / scale;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    ctx.drawImage(img, srcX, srcY, srcSize, srcSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.92)
    );
    if (!blob) {
      setError('Kırpma başarısız');
      return;
    }

    const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
    await onConfirm(file);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-surface/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-elevated sm:rounded-3xl sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Profil fotoğrafını kırp"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="zara-eyebrow">Fotoğraf</p>
            <h2 className="mt-1 text-lg font-bold">Kırp ve ayarla</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Sürükle · yakınlaştır · yuvarlak alanda nasıl görüneceğini seç
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-xl p-2 text-muted-foreground hover:bg-muted disabled:opacity-50"
            aria-label="İptal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div ref={stageRef} className="mx-auto w-full max-w-[320px]">
          <div
            className="relative mx-auto touch-none overflow-hidden rounded-full bg-canvas shadow-inner"
            style={{ width: stageSize, height: stageSize }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {natural && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt=""
                draggable={false}
                className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
                style={{
                  width: displayW,
                  height: displayH,
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                }}
              />
            )}
            <div className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/80 ring-inset" />
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy || zoom <= MIN_ZOOM}
              onClick={() => setZoomClamped(zoom - 0.1)}
              className="rounded-xl border border-border p-2 disabled:opacity-40"
              aria-label="Küçült"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              disabled={busy}
              onChange={(e) => setZoomClamped(Number(e.target.value))}
              className="h-2 flex-1 cursor-pointer accent-brand"
              aria-label="Yakınlaştırma"
            />
            <button
              type="button"
              disabled={busy || zoom >= MAX_ZOOM}
              onClick={() => setZoomClamped(zoom + 0.1)}
              className="rounded-xl border border-border p-2 disabled:opacity-40"
              aria-label="Büyüt"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={resetView}
              className="rounded-xl border border-border p-2 text-muted-foreground disabled:opacity-40"
              aria-label="Sıfırla"
              title="Sıfırla"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
          <p className="text-center text-[11px] text-muted-foreground">
            Boyut: {Math.round(zoom * 100)}%
          </p>
        </div>

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-center text-xs font-medium text-danger">
            {error}
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-xl border border-border px-4 py-3 text-sm font-semibold disabled:opacity-50"
          >
            İptal
          </button>
          <button
            type="button"
            disabled={busy || !natural}
            onClick={() => void exportCrop()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-brand-dark disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}
