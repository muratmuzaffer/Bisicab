'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Clock, Coins, CalendarDays, Loader2, Sparkles, X } from 'lucide-react';
import { AvatarCropper } from '@/components/avatar-cropper';
import { DriverAvatar } from '@/components/driver-avatar';
import type { DriverEarningsRow } from '@/lib/earnings';
import {
  EARNINGS_STATS_FROM_LABEL,
  formatEarningsTl,
  HOURLY_EARNINGS_TL,
} from '@/lib/earnings';

export function ProfileSheet({
  open,
  onClose,
  driverName,
  avatarUrl,
  stats,
  asOfLabel,
  canUpload,
  onAvatarUpdated,
  onLogout,
}: {
  open: boolean;
  onClose: () => void;
  driverName: string;
  avatarUrl: string | null;
  stats: DriverEarningsRow | null;
  /** örn. "bugüne kadar" */
  asOfLabel?: string;
  canUpload: boolean;
  onAvatarUpdated: (url: string) => void;
  onLogout?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [cropSrc, setCropSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setError('');
      if (cropSrc) {
        URL.revokeObjectURL(cropSrc);
        setCropSrc(null);
      }
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !cropSrc && !uploading) onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose, cropSrc, uploading]);

  if (!open) return null;

  const needsPhoto = canUpload && !avatarUrl;

  const pickFile = (file: File | null) => {
    if (!file || !canUpload) return;
    setError('');
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc(URL.createObjectURL(file));
    if (inputRef.current) inputRef.current.value = '';
  };

  const cancelCrop = () => {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc(null);
  };

  const uploadCropped = async (file: File) => {
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/profile/avatar', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Yükleme başarısız');
      onAvatarUpdated(json.avatarUrl as string);
      if (cropSrc) URL.revokeObjectURL(cropSrc);
      setCropSrc(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yükleme başarısız');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[70] flex items-end justify-center bg-surface/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
        onClick={cropSrc ? undefined : onClose}
        role="presentation"
      >
        <div
          className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-elevated sm:rounded-3xl sm:p-6"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Profil"
        >
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <p className="zara-eyebrow">Profil</p>
              <h2 className="mt-1 text-lg font-bold">{driverName}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {asOfLabel ?? `${EARNINGS_STATS_FROM_LABEL} toplam`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-muted-foreground hover:bg-muted"
              aria-label="Kapat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-3 border-b border-border/60 pb-6">
            <div className="relative">
              <DriverAvatar name={driverName} avatarUrl={avatarUrl} size="xl" />
              {canUpload && (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => inputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-foreground shadow-sm transition hover:bg-brand disabled:opacity-60"
                  aria-label="Fotoğraf yükle"
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
            {needsPhoto ? (
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="flex w-full max-w-xs flex-col items-center gap-1 rounded-2xl border border-brand/40 bg-brand/10 px-4 py-3 text-center transition hover:bg-brand/20 disabled:opacity-60"
              >
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-dark">
                  <Sparkles className="h-4 w-4" />
                  Fotoğrafını ekle
                </span>
                <span className="text-[11px] leading-snug text-muted-foreground">
                  Kırp, büyüt ve yuvarlak alanda konumlandır
                </span>
              </button>
            ) : canUpload ? (
              <p className="text-center text-xs text-muted-foreground">
                Değiştirmek için kamera ikonuna dokun — kırpma ve boyut ayarı çıkar
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Bu profili görüntülüyorsunuz</p>
            )}
            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-center text-xs font-medium text-danger">
                {error}
              </p>
            )}
          </div>

          <p className="mt-5 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {asOfLabel ?? EARNINGS_STATS_FROM_LABEL}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <StatTile
              icon={<Coins className="h-4 w-4" />}
              label="Toplam kazanç"
              value={stats ? formatEarningsTl(stats.earnings) : '—'}
            />
            <StatTile
              icon={<CalendarDays className="h-4 w-4" />}
              label="Toplam vardiya"
              value={stats ? String(stats.shiftCount) : '—'}
            />
            <StatTile
              icon={<Clock className="h-4 w-4" />}
              label="Toplam saat"
              value={stats ? `${stats.totalHours}s` : '—'}
            />
            <StatTile
              icon={<CalendarDays className="h-4 w-4" />}
              label="Çalışılan gün"
              value={stats ? String(stats.dayCount) : '—'}
            />
          </div>

          {stats && (
            <p className="mt-4 text-center text-[11px] text-muted-foreground">
              Temmuz’dan bugüne · {formatEarningsTl(HOURLY_EARNINGS_TL)}/saat
              {stats.doublePayHours > 0 ? ` · ${stats.doublePayHours}s çift mesai` : ''}
            </p>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="mt-5 w-full rounded-xl border border-border px-4 py-3 text-sm font-semibold text-danger transition hover:bg-red-50"
            >
              Çıkış yap
            </button>
          )}
        </div>
      </div>

      {cropSrc && (
        <AvatarCropper
          imageUrl={cropSrc}
          busy={uploading}
          onCancel={cancelCrop}
          onConfirm={uploadCropped}
        />
      )}
    </>
  );
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-canvas/50 px-3 py-3 text-center">
      <div className="mb-1 flex items-center justify-center gap-1 text-muted-foreground">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-sm font-black tracking-tight sm:text-base">{value}</p>
    </div>
  );
}
