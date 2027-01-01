'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { useOptionalDriverIdentity } from '@/components/driver-identity';
import type { BoardingEntry } from '@/lib/panel-types';
import { excelBoardingColumns } from '@/lib/panel-stops';
import { formatDateTrDots, formatPriceTr, todayIsoDateIstanbul } from '@/lib/panel-utils';
import { isPanelOnlyUser } from '@/lib/user-restrictions';

const PANEL_ADMIN_TITLE = (
  <>
    <span className="border-b-2 border-brand">Bisi</span>cab Panel Admin
  </>
);

export function AdminBoardingsClient() {
  const identity = useOptionalDriverIdentity();
  const chiefNoPassword = isPanelOnlyUser(identity?.name);
  const [adminPassword, setAdminPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState('');
  const [date, setDate] = useState(todayIsoDateIstanbul());
  const [rows, setRows] = useState<BoardingEntry[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [bootDone, setBootDone] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/panel/admin/boardings?date=${date}`, {
        cache: 'no-store',
      });
      if (res.status === 401) {
        setAuthed(false);
        setRows([]);
        setSelected(new Set());
        return;
      }
      const json = (await res.json()) as { error?: string; boardings?: BoardingEntry[] };
      if (!res.ok) throw new Error(json.error ?? 'Okunamadı');
      setAuthed(true);
      setRows(json.boardings ?? []);
      setSelected(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Okunamadı');
    } finally {
      setLoading(false);
      setBootDone(true);
    }
  }, [date]);

  useEffect(() => {
    void load();
  }, [load]);

  // Şef oturumu geç gelirse (panel skip gate) yeniden dene
  useEffect(() => {
    if (!chiefNoPassword || authed) return;
    if (!identity?.authenticated) return;
    void load();
  }, [chiefNoPassword, identity?.authenticated, authed, load]);

  const allSelected = rows.length > 0 && selected.size === rows.length;
  const selectedCount = selected.size;

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(rows.map((r) => r.id)));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/panel/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Giriş başarısız');
      setAuthed(true);
      await load();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Giriş başarısız');
    }
  };

  const handleDelete = async () => {
    if (selectedCount === 0) return;
    const ok = window.confirm(`${selectedCount} kayıt silinecek. Emin misin?`);
    if (!ok) return;

    setDeleting(true);
    setError('');
    try {
      const res = await fetch('/api/panel/admin/boardings', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [...selected] }),
      });
      const json = (await res.json()) as { error?: string; deleted?: number };
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      if (!res.ok) throw new Error(json.error ?? 'Silinemedi');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Silinemedi');
    } finally {
      setDeleting(false);
    }
  };

  const downloadExcel = async () => {
    setDownloading(true);
    setError('');
    try {
      const res = await fetch(`/api/panel/admin/boardings?format=xlsx`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error ?? 'Excel indirilemedi');
      }
      const blob = await res.blob();
      const type = blob.type || '';
      if (type.includes('text/csv') || type.includes('application/json')) {
        throw new Error('Sunucu Excel yerine yanlış format döndü');
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'GUNLUK-BINIS-VERILERI.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Excel indirilemedi');
    } finally {
      setDownloading(false);
    }
  };

  const selectedLabel = useMemo(
    () => (selectedCount > 0 ? `${selectedCount} seçili` : null),
    [selectedCount]
  );

  if (!authed) {
    // Şef: şifre formu yok — oturumla doğrudan erişim
    if (chiefNoPassword || !bootDone) {
      return (
        <AppShell title={PANEL_ADMIN_TITLE} subtitle="Biniş kayıtları yönetimi">
          <div className="flex flex-col items-center justify-center gap-4 py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            {bootDone && chiefNoPassword && !identity?.authenticated ? (
              <p className="max-w-xs text-center text-xs leading-relaxed text-muted-foreground">
                Panel Admin için önce Can Ateşgüneş hesabıyla giriş yapın.
              </p>
            ) : null}
          </div>
        </AppShell>
      );
    }

    return (
      <AppShell title={PANEL_ADMIN_TITLE} subtitle="Biniş kayıtları yönetimi">
        <div className="flex justify-center py-6">
          <form
            onSubmit={(e) => void handleLogin(e)}
            className="w-full max-w-sm border border-border/70 p-8"
          >
            <p className="zara-eyebrow">BisiCab</p>
            <h2 className="mt-3 text-sm tracking-zara-wide">Panel Admin</h2>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Biniş kayıtlarını görmek için şifre girin.
            </p>

            <label className="mt-10 block">
              <span className="zara-eyebrow">Şifre</span>
              <input
                type="password"
                className="input-field mt-1"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                autoComplete="current-password"
                autoFocus
                required
              />
            </label>

            {authError && (
              <p className="mt-4 text-[10px] font-medium uppercase tracking-zara text-danger">
                {authError}
              </p>
            )}

            <button type="submit" className="btn-primary mt-8 w-full">
              Giriş
            </button>

            <Link
              href="/panel"
              className="zara-eyebrow mt-6 block text-center transition hover:text-foreground"
            >
              Panele dön
            </Link>
          </form>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={PANEL_ADMIN_TITLE} subtitle="Biniş kayıtları yönetimi" maxWidth="6xl">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <label className="block">
            <span className="zara-eyebrow">Tarih</span>
            <input
              type="date"
              className="input-field mt-1 w-auto"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void load()} className="btn-ghost">
              Yenile
            </button>
            <button
              type="button"
              disabled={deleting || selectedCount === 0}
              onClick={() => void handleDelete()}
              className="btn-danger"
            >
              {deleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Sil{selectedLabel ? ` (${selectedCount})` : ''}
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={() => void downloadExcel()}
              className="btn-primary px-4 py-2 text-[10px]"
            >
              {downloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Excel indir
            </button>
          </div>
        </div>

        {error && (
          <p className="border-l-2 border-danger px-4 py-3 text-xs text-danger">{error}</p>
        )}

        <div className="overflow-x-auto border border-border/70">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : rows.length === 0 ? (
            <p className="py-16 text-center text-xs text-muted-foreground">
              {formatDateTrDots(date)} için kayıt yok.
            </p>
          ) : (
            <table className="min-w-full border-collapse text-left text-xs">
              <thead className="bg-foreground text-[10px] font-medium uppercase tracking-zara text-white">
                <tr>
                  <th rowSpan={2} className="border border-white/15 px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="h-3.5 w-3.5 accent-brand"
                      aria-label="Tümünü seç"
                    />
                  </th>
                  <th rowSpan={2} className="border border-white/15 px-3 py-3">
                    Personel
                  </th>
                  <th rowSpan={2} className="border border-white/15 px-3 py-3">
                    Biniş
                  </th>
                  <th rowSpan={2} className="border border-white/15 px-3 py-3">
                    İniş
                  </th>
                  <th rowSpan={2} className="border border-white/15 px-3 py-3">
                    Güzergah dışı
                  </th>
                  <th colSpan={3} className="border border-white/15 px-3 py-2 text-center">
                    Yolcu sayısı
                  </th>
                  <th rowSpan={2} className="border border-white/15 px-3 py-3">
                    Ödeme
                  </th>
                  <th rowSpan={2} className="border border-white/15 px-3 py-3">
                    Fiyat
                  </th>
                </tr>
                <tr>
                  <th className="border border-white/15 px-3 py-2 text-center">Kadın</th>
                  <th className="border border-white/15 px-3 py-2 text-center">Erkek</th>
                  <th className="border border-white/15 px-3 py-2 text-center">Çocuk</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const checked = selected.has(row.id);
                  const cols = excelBoardingColumns(row);
                  return (
                    <tr
                      key={row.id}
                      className={checked ? 'bg-brand/10' : 'bg-white'}
                    >
                      <td className="border border-border/60 px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOne(row.id)}
                          className="h-3.5 w-3.5 accent-foreground"
                          aria-label={`${row.personnelName} seç`}
                        />
                      </td>
                      <td className="border border-border/60 px-3 py-3">{row.personnelName}</td>
                      <td className="border border-border/60 px-3 py-3">{cols.boarding}</td>
                      <td className="border border-border/60 px-3 py-3">
                        {cols.alighting || '—'}
                      </td>
                      <td className="border border-border/60 px-3 py-3">
                        {cols.offRoute || '—'}
                      </td>
                      <td className="border border-border/60 px-3 py-3 text-center tabular-nums">
                        {row.women}
                      </td>
                      <td className="border border-border/60 px-3 py-3 text-center tabular-nums">
                        {row.men}
                      </td>
                      <td className="border border-border/60 px-3 py-3 text-center tabular-nums">
                        {row.children}
                      </td>
                      <td className="border border-border/60 px-3 py-3 uppercase tracking-zara text-[10px]">
                        {row.paymentMethod}
                      </td>
                      <td className="border border-border/60 px-3 py-3 text-right tabular-nums">
                        ₺ {formatPriceTr(row.priceTry)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <p className="zara-eyebrow">
          {rows.length} kayıt
          {selectedCount > 0 ? ` · ${selectedCount} seçili` : ''} · satır seçip sil
        </p>
      </div>
    </AppShell>
  );
}
