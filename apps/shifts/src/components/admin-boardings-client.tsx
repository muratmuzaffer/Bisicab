'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Lock, Trash2 } from 'lucide-react';
import type { BoardingEntry } from '@/lib/panel-types';
import { formatDateTrDots, formatPriceTr, todayIsoDateIstanbul } from '@/lib/panel-utils';

export function AdminBoardingsClient() {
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
    }
  }, [date]);

  useEffect(() => {
    void load();
  }, [load]);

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
      const res = await fetch(`/api/panel/admin/boardings?date=${date}&format=xlsx`, {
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
      a.download = `GUNLUK-BINIS-VERILERI-${date}.xlsx`;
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
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F7] p-6">
        <form
          onSubmit={(e) => void handleLogin(e)}
          className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-neutral-100"
        >
          <div className="flex items-center gap-2 text-lg font-bold text-neutral-900">
            <Lock className="h-5 w-5 text-[#2E9B45]" />
            Panel Admin
          </div>
          <p className="text-sm text-neutral-500">Biniş kayıtlarını görmek için şifre gir.</p>
          {authError && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
              {authError}
            </p>
          )}
          <input
            type="password"
            className="w-full rounded-2xl border border-neutral-200 px-4 py-3 text-sm outline-none focus:border-[#2E9B45] focus:ring-2 focus:ring-[#2E9B45]/20"
            placeholder="Şifre"
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button
            type="submit"
            className="w-full rounded-full bg-[#2E9B45] py-3 text-sm font-bold text-white shadow-lg shadow-[#2E9B45]/25"
          >
            Giriş
          </button>
          <Link
            href="/panel"
            className="block text-center text-sm font-semibold text-[#2E9B45] hover:underline"
          >
            Panele dön
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F7]">
      <header className="border-b border-[#2E9B45]/20 bg-[#2E9B45] px-6 py-4 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold">
            <span className="text-[#F5C518]">Bisi</span>cab Biniş Admin
          </h1>
          <nav className="flex flex-wrap gap-2 text-sm font-semibold">
            <Link
              href="/panel"
              className="rounded-full bg-white/15 px-3 py-1.5 text-white hover:bg-white/25"
            >
              Panel
            </Link>
            <Link
              href="/panel/admin"
              className="rounded-full bg-[#F5C518] px-3 py-1.5 text-[#1a1a1a]"
            >
              Admin
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="text-sm font-bold text-neutral-700">
            Tarih
            <input
              type="date"
              className="mt-1 block rounded-2xl border border-neutral-200 bg-white px-3 py-2 text-sm"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-full bg-white px-4 py-2 text-sm font-bold text-neutral-700 ring-1 ring-neutral-200"
            >
              Yenile
            </button>
            <button
              type="button"
              disabled={deleting || selectedCount === 0}
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Sil{selectedLabel ? ` (${selectedCount})` : ''}
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={() => void downloadExcel()}
              className="inline-flex items-center gap-2 rounded-full bg-[#2E9B45] px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Excel indir (.xlsx)
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-neutral-100">
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-[#2E9B45]" />
            </div>
          ) : rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-neutral-400">
              {formatDateTrDots(date)} için kayıt yok.
            </p>
          ) : (
            <table className="min-w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#1F4E79] text-white">
                  <th rowSpan={2} className="border border-[#8FAADC] px-2 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 accent-[#F5C518]"
                      aria-label="Tümünü seç"
                    />
                  </th>
                  <th rowSpan={2} className="border border-[#8FAADC] px-3 py-2.5 font-bold">
                    PERSONEL
                  </th>
                  <th rowSpan={2} className="border border-[#8FAADC] px-3 py-2.5 font-bold">
                    BİNİŞ
                  </th>
                  <th rowSpan={2} className="border border-[#8FAADC] px-3 py-2.5 font-bold">
                    İNİŞ
                  </th>
                  <th rowSpan={2} className="border border-[#8FAADC] px-3 py-2.5 font-bold">
                    GÜZERGAH DIŞI
                  </th>
                  <th
                    colSpan={3}
                    className="border border-[#8FAADC] px-3 py-2 text-center font-bold"
                  >
                    YOLCU SAYISI
                  </th>
                  <th rowSpan={2} className="border border-[#8FAADC] px-3 py-2.5 font-bold">
                    ÖDEME YÖNTEMİ
                  </th>
                  <th rowSpan={2} className="border border-[#8FAADC] px-3 py-2.5 font-bold">
                    FİYAT
                  </th>
                </tr>
                <tr className="bg-[#1F4E79] text-white">
                  <th className="border border-[#8FAADC] px-3 py-1.5 text-center font-bold">
                    KADIN
                  </th>
                  <th className="border border-[#8FAADC] px-3 py-1.5 text-center font-bold">
                    ERKEK
                  </th>
                  <th className="border border-[#8FAADC] px-3 py-1.5 text-center font-bold">
                    ÇOCUK
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => {
                  const checked = selected.has(row.id);
                  return (
                    <tr
                      key={row.id}
                      className={
                        checked
                          ? 'bg-red-50'
                          : i % 2 === 0
                            ? 'bg-[#DDEBF7]'
                            : 'bg-white'
                      }
                    >
                      <td className="border border-[#8FAADC] px-2 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOne(row.id)}
                          className="h-4 w-4 accent-red-600"
                          aria-label={`${row.personnelName} seç`}
                        />
                      </td>
                      <td className="border border-[#8FAADC] px-3 py-2.5 font-semibold">
                        {row.personnelName}
                      </td>
                      <td className="border border-[#8FAADC] px-3 py-2.5">{row.boardingStop}</td>
                      <td className="border border-[#8FAADC] px-3 py-2.5">{row.alightingStop}</td>
                      <td className="border border-[#8FAADC] px-3 py-2.5 text-neutral-400">—</td>
                      <td className="border border-[#8FAADC] px-3 py-2.5 text-center tabular-nums">
                        {row.women}
                      </td>
                      <td className="border border-[#8FAADC] px-3 py-2.5 text-center tabular-nums">
                        {row.men}
                      </td>
                      <td className="border border-[#8FAADC] px-3 py-2.5 text-center tabular-nums">
                        {row.children}
                      </td>
                      <td className="border border-[#8FAADC] px-3 py-2.5 font-semibold text-[#2E9B45]">
                        {row.paymentMethod}
                      </td>
                      <td className="border border-[#8FAADC] px-3 py-2.5 text-right tabular-nums">
                        ₺ {formatPriceTr(row.priceTry)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <p className="text-xs text-neutral-400">
          {rows.length} kayıt
          {selectedCount > 0 ? ` · ${selectedCount} seçili` : ''} · Satır seçip Sil.
        </p>
      </main>
    </div>
  );
}
