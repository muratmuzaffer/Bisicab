'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Plus, Trash2, Upload, XCircle } from 'lucide-react';
import { APP_NAV_ITEMS } from '@/components/app-nav';
import {
  AdminLogin,
  AdminNotice,
  AdminSection,
  AdminShell,
  useAdminSessionCheck,
} from '@/components/admin-shell';
import { useNavFlags } from '@/components/nav-flags-provider';
import { formatPrice } from '@/lib/market-utils';
import { defaultNavFlags, mergeNavFlags, type NavFlags } from '@/lib/nav-flags';
import type { ParsedShiftRow, ShiftSwap } from '@/lib/types';
import type { DriverVisit } from '@/lib/visit-types';
import { isMarketSwap } from '@/lib/swap-utils';
import { cn, formatDateTr, formatMonthYear, MONTH_NAMES_TR } from '@/lib/utils';

function formatVisitWhen(iso: string): string {
  return new Date(iso).toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminClient() {
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [title, setTitle] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState('');
  const [parsedRows, setParsedRows] = useState<ParsedShiftRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [cancelRequests, setCancelRequests] = useState<ShiftSwap[]>([]);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelActionId, setCancelActionId] = useState<string | null>(null);
  const [visits, setVisits] = useState<DriverVisit[]>([]);
  const [visitsLoading, setVisitsLoading] = useState(false);
  const [visitsError, setVisitsError] = useState('');
  const [navFlags, setNavFlags] = useState<NavFlags>(defaultNavFlags);
  const [navSaving, setNavSaving] = useState(false);
  const { refresh: refreshNavFlags, applyFlags } = useNavFlags();

  useAdminSessionCheck(setAuthed);

  const loadCancelRequests = useCallback(async () => {
    setCancelLoading(true);
    try {
      const res = await fetch('/api/admin/swap-cancellations');
      const json = (await res.json()) as { error?: string; requests?: ShiftSwap[] };
      if (!res.ok) {
        setError(json.error ?? 'İptal talepleri yüklenemedi');
        setCancelRequests([]);
        return;
      }
      setCancelRequests(json.requests ?? []);
    } catch {
      setError('İptal talepleri yüklenemedi');
      setCancelRequests([]);
    } finally {
      setCancelLoading(false);
    }
  }, []);

  const loadVisits = useCallback(async () => {
    setVisitsLoading(true);
    setVisitsError('');
    try {
      const res = await fetch('/api/admin/visits');
      const json = (await res.json()) as { error?: string; visits?: DriverVisit[] };
      if (!res.ok) {
        setVisitsError(json.error ?? 'Girişler yüklenemedi');
        setVisits([]);
        return;
      }
      setVisits(json.visits ?? []);
    } catch {
      setVisitsError('Girişler yüklenemedi');
      setVisits([]);
    } finally {
      setVisitsLoading(false);
    }
  }, []);

  const loadNavFlags = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/nav-flags', { cache: 'no-store' });
      const json = (await res.json()) as { flags?: NavFlags; error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Menü ayarları yüklenemedi');
        return;
      }
      if (json.flags) setNavFlags(json.flags);
    } catch {
      setError('Menü ayarları yüklenemedi');
    }
  }, []);

  useEffect(() => {
    if (authed) {
      loadCancelRequests();
      loadVisits();
      void loadNavFlags();
    }
  }, [authed, loadCancelRequests, loadVisits, loadNavFlags]);

  const saveNavFlags = async (next: NavFlags) => {
    setNavSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/admin/nav-flags', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flags: next }),
      });
      const json = (await res.json()) as { flags?: NavFlags; error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Menü kaydedilemedi');
      const saved = json.flags ? mergeNavFlags(json.flags) : next;
      setNavFlags(saved);
      applyFlags(saved);
      await refreshNavFlags();
      setMessage('Menü görünürlüğü güncellendi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Menü kaydedilemedi');
      await loadNavFlags();
    } finally {
      setNavSaving(false);
    }
  };

  const toggleNavItem = (href: string) => {
    const currentlyOn = navFlags[href] !== false;
    const next = { ...navFlags, [href]: !currentlyOn };
    setNavFlags(next);
    void saveNavFlags(next);
  };

  const setAllNav = (enabled: boolean) => {
    const next = Object.fromEntries(APP_NAV_ITEMS.map((i) => [i.href, enabled])) as NavFlags;
    setNavFlags(next);
    void saveNavFlags(next);
  };

  const handleCancelDecision = async (id: string, action: 'approve' | 'reject') => {
    const label = action === 'approve' ? 'onaylamak' : 'reddetmek';
    if (!window.confirm(`Bu iptal talebini ${label} istediğinize emin misiniz?`)) return;

    setCancelActionId(id);
    setError('');
    try {
      const res = await fetch('/api/admin/swap-cancellations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'İşlem başarısız');
      setMessage(
        action === 'approve'
          ? 'Değişim iptal edildi, çizelge güncellenecek.'
          : 'İptal talebi reddedildi.'
      );
      await loadCancelRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İşlem başarısız');
    } finally {
      setCancelActionId(null);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setAuthError(json.error ?? 'Şifre hatalı');
        return;
      }
      setPassword('');
      setAuthed(true);
    } catch {
      setAuthError('Sunucuya ulaşılamadı');
    }
  };

  const handlePdfUpload = async () => {
    if (!pdfFile) return;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const form = new FormData();
      form.append('file', pdfFile);
      form.append('year', String(year));
      form.append('month', String(month));

      const res = await fetch('/api/admin/parse-pdf', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'PDF okunamadı');
      if (json.year) setYear(json.year);
      if (json.month) setMonth(json.month);
      if (json.year && json.month) {
        setTitle(`${formatMonthYear(json.year, json.month)} Vardiya Çizelgesi`);
      }
      setParsedRows(json.rows ?? []);
      const monthLabel = json.month ? formatMonthYear(json.year, json.month) : '';
      const dupNote =
        json.removedDuplicates > 0 ? ` (${json.removedDuplicates} tekrar temizlendi)` : '';
      setMessage(
        `${json.rows?.length ?? 0} vardiya, ${json.driverCount ?? 0} sürücü PDF'den çıkarıldı` +
          dupNote +
          (json.detectedFromPdf && monthLabel
            ? ` (${monthLabel} otomatik algılandı${json.detectedSource === 'filename' ? ', dosya adından' : ''})`
            : '') +
          '. Kontrol edip yayınlayın.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleCsvParse = () => {
    setError('');
    const rows = csvText
      .split(/\r?\n/)
      .filter(Boolean);
    if (rows.length < 2) {
      setError('CSV en az başlık + 1 satır olmalı');
      return;
    }
    fetch('/api/admin/parse-csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv: csvText }),
    })
      .then((r) => r.json())
      .then((json) => {
        setParsedRows(json.rows ?? []);
        setMessage(`${json.rows?.length ?? 0} satır CSV'den yüklendi.`);
      });
  };

  const addManualRow = () => {
    setParsedRows((prev) => [
      ...prev,
      {
        driverName: '',
        shiftDate: `${year}-${String(month).padStart(2, '0')}-01`,
        startTime: '09:00',
        endTime: '13:00',
        durationHours: 4,
        slotLabel: '4s',
      },
    ]);
  };

  const updateRow = (idx: number, field: keyof ParsedShiftRow, value: string | number) => {
    setParsedRows((prev) => {
      const next = [...prev];
      const row = { ...next[idx]! };
      if (field === 'durationHours') {
        row.durationHours = Number(value) === 8 ? 8 : 4;
        row.slotLabel = row.durationHours === 4 ? '4s' : '8s';
      } else if (field === 'driverName') {
        row.driverName = String(value);
      } else if (field === 'shiftDate') {
        row.shiftDate = String(value);
      } else if (field === 'startTime') {
        row.startTime = String(value);
      } else if (field === 'endTime') {
        row.endTime = String(value);
      }
      next[idx] = row;
      return next;
    });
  };

  const removeRow = (idx: number) => {
    setParsedRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handlePublish = async (publish: boolean) => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const form = new FormData();
      form.append('year', String(year));
      form.append('month', String(month));
      form.append('title', title || `${formatMonthYear(year, month)} Vardiya Çizelgesi`);
      form.append('published', String(publish));
      form.append('entries', JSON.stringify(parsedRows));
      if (pdfFile) form.append('pdf', pdfFile);

      const res = await fetch('/api/admin/publish', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Kayıt başarısız');
      setMessage(
        publish
          ? `${formatMonthYear(json.year ?? year, json.month ?? month)} çizelgesi yayınlandı!` +
              (json.removedDuplicates > 0 ? ` (${json.removedDuplicates} tekrar silindi)` : '') +
              ' Ana sayfada görmek için sayfayı yenileyin.'
          : 'Taslak kaydedildi.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  if (!authed) {
    return (
      <AdminLogin
        title="Vardiya Yönetimi"
        description="Devam etmek için yönetici şifresini girin."
        password={password}
        onPasswordChange={setPassword}
        onSubmit={handleLogin}
        error={authError}
      />
    );
  }

  return (
    <AdminShell title="Vardiya Yönetimi">
      {message && <AdminNotice tone="success">{message}</AdminNotice>}
      {error && <AdminNotice tone="error">{error}</AdminNotice>}

      <AdminSection
        title="Menü görünürlüğü"
        description="Pasif menü tamamen gizlenir; düzen kalanlara göre uyarlanır. Aktif edince eski yerine döner."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={navSaving}
              onClick={() => setAllNav(true)}
              className="btn-ghost"
            >
              Tümünü aç
            </button>
            <button
              type="button"
              disabled={navSaving}
              onClick={() => setAllNav(false)}
              className="btn-danger"
            >
              Tümünü kapat
            </button>
          </div>
        }
      >
        <ul className="divide-y divide-border/60 border-y border-border/60">
          {APP_NAV_ITEMS.map((item) => {
            const enabled = navFlags[item.href] !== false;
            const Icon = item.icon;
            return (
              <li key={item.href} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-zara">{item.label}</p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">{item.href}</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  disabled={navSaving}
                  onClick={() => toggleNavItem(item.href)}
                  className={cn(
                    'shrink-0 border px-3 py-1.5 text-[10px] font-medium uppercase tracking-zara transition disabled:opacity-40',
                    enabled
                      ? 'border-foreground bg-foreground text-white'
                      : 'border-border text-muted-foreground hover:border-foreground'
                  )}
                >
                  {enabled ? 'Açık' : 'Kapalı'}
                </button>
              </li>
            );
          })}
        </ul>
        {navSaving && (
          <p className="zara-eyebrow mt-4 flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Kaydediliyor
          </p>
        )}
      </AdminSection>

      <AdminSection
        title="Site girişleri"
        description="Sürücü telefonla giriş yaptığında kaydedilir. Son 150 giriş."
        action={
          <button
            type="button"
            onClick={loadVisits}
            disabled={visitsLoading}
            className="btn-ghost"
          >
            {visitsLoading ? 'Yükleniyor' : 'Yenile'}
          </button>
        }
      >
        {visitsError && <AdminNotice tone="error">{visitsError}</AdminNotice>}
        {visits.length === 0 && !visitsError ? (
          <p className="text-xs text-muted-foreground">
            {visitsLoading ? 'Yükleniyor…' : 'Henüz giriş kaydı yok.'}
          </p>
        ) : (
          <div className="overflow-x-auto border border-border/70">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border/70 text-[10px] font-medium uppercase tracking-zara text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Sürücü</th>
                  <th className="px-4 py-3">Giriş zamanı</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {visits.map((visit) => (
                  <tr key={visit.id}>
                    <td className="px-4 py-3">{visit.driverName}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatVisitWhen(visit.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminSection>

      <AdminSection
        title="Değişim iptal talepleri"
        action={
          <button
            type="button"
            onClick={loadCancelRequests}
            disabled={cancelLoading}
            className="btn-ghost"
          >
            {cancelLoading ? 'Yükleniyor' : 'Yenile'}
          </button>
        }
      >
        {cancelRequests.length === 0 ? (
          <p className="text-xs text-muted-foreground">Bekleyen iptal talebi yok.</p>
        ) : (
          <ul className="divide-y divide-border/60 border-y border-border/60">
            {cancelRequests.map((swap) => (
              <li key={swap.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div className="min-w-0">
                  {isMarketSwap(swap) && <p className="zara-eyebrow mb-1">Pazar</p>}
                  <p className="text-xs font-medium uppercase tracking-zara">
                    {isMarketSwap(swap) ? (
                      <>
                        {swap.partnerName} → {swap.requesterName}
                        {swap.soldPrice != null && (
                          <span className="ml-2 normal-case tracking-normal text-muted-foreground">
                            {formatPrice(swap.soldPrice)}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        {swap.requesterName}
                        {swap.requesterShifts.length > 0 && swap.partnerShifts.length > 0 && (
                          <> ↔ {swap.partnerName}</>
                        )}
                        {swap.requesterShifts.length === 0 && swap.partnerShifts.length > 0 && (
                          <span className="text-muted-foreground"> ← {swap.partnerName}</span>
                        )}
                        {swap.partnerShifts.length === 0 && swap.requesterShifts.length > 0 && (
                          <span className="text-muted-foreground"> → {swap.partnerName}</span>
                        )}
                      </>
                    )}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Talep eden: <span className="text-foreground">{swap.cancelRequestedBy ?? '—'}</span>
                    {swap.cancelRequestedAt && (
                      <>
                        {' · '}
                        {new Date(swap.cancelRequestedAt).toLocaleString('tr-TR', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </>
                    )}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {swap.partnerShifts.map((s) => formatDateTr(s.date)).join(', ')}
                    {swap.requesterShifts.length > 0 &&
                      ` · verilen: ${swap.requesterShifts.map((s) => formatDateTr(s.date)).join(', ')}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCancelDecision(swap.id, 'approve')}
                    disabled={cancelActionId === swap.id}
                    className="btn-primary px-4 py-2 text-[10px]"
                  >
                    {cancelActionId === swap.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    Onayla
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCancelDecision(swap.id, 'reject')}
                    disabled={cancelActionId === swap.id}
                    className="btn-ghost"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reddet
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminSection>

      <AdminSection title="Ay seçimi">
        <div className="grid gap-6 sm:grid-cols-3">
          <label className="block">
            <span className="zara-eyebrow">Yıl</span>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="input-field mt-1"
            />
          </label>
          <label className="block">
            <span className="zara-eyebrow">Ay</span>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="input-field mt-1"
            >
              {MONTH_NAMES_TR.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="zara-eyebrow">Başlık</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`${formatMonthYear(year, month)} Vardiya`}
              className="input-field mt-1"
            />
          </label>
        </div>
      </AdminSection>

      <AdminSection
        title="PDF yükle"
        description="Vardiya PDF'ini yükleyin. Sistem metin çıkarmayı dener; sonucu tabloda düzenleyebilirsiniz."
      >
        <input
          type="file"
          accept=".pdf"
          onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
          className="block w-full text-xs text-muted-foreground file:mr-4 file:border file:border-border file:bg-white file:px-4 file:py-2 file:text-[10px] file:font-medium file:uppercase file:tracking-zara file:text-foreground"
        />
        <button
          type="button"
          onClick={handlePdfUpload}
          disabled={!pdfFile || loading}
          className="btn-secondary mt-6"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          PDF&apos;den oku
        </button>
      </AdminSection>

      <AdminSection
        title="CSV / Excel içe aktar"
        description="Format: isim,tarih,başlangıç,bitiş,süre — örnek: Ahmet Yılmaz,2026-01-15,09:00,13:00,4s"
      >
        <textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={5}
          placeholder="driver_name,date,start_time,end_time,duration&#10;Ahmet Yılmaz,2026-01-05,09:00,13:00,4s"
          className="w-full border border-border bg-white px-3 py-2 font-mono text-xs outline-none focus:border-foreground"
        />
        <button type="button" onClick={handleCsvParse} className="btn-secondary mt-6">
          CSV yükle
        </button>
      </AdminSection>

      <AdminSection
        title={`Vardiya kayıtları (${parsedRows.length})`}
        action={
          <button type="button" onClick={addManualRow} className="btn-ghost">
            <Plus className="h-3.5 w-3.5" />
            Satır ekle
          </button>
        }
      >
        {parsedRows.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Henüz kayıt yok. PDF, CSV yükleyin veya manuel ekleyin.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-left text-[10px] font-medium uppercase tracking-zara text-muted-foreground">
                  <th className="pb-3 pr-3">Sürücü</th>
                  <th className="pb-3 pr-3">Tarih</th>
                  <th className="pb-3 pr-3">Başlangıç</th>
                  <th className="pb-3 pr-3">Bitiş</th>
                  <th className="pb-3 pr-3">Süre</th>
                  <th className="pb-3" />
                </tr>
              </thead>
              <tbody>
                {parsedRows.map((row, idx) => (
                  <tr key={idx} className="border-b border-border/40">
                    <td className="py-2 pr-3">
                      <input
                        value={row.driverName}
                        onChange={(e) => updateRow(idx, 'driverName', e.target.value)}
                        className="w-full min-w-[140px] border border-border px-2 py-1.5 outline-none focus:border-foreground"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="date"
                        value={row.shiftDate}
                        onChange={(e) => updateRow(idx, 'shiftDate', e.target.value)}
                        className="border border-border px-2 py-1.5 outline-none focus:border-foreground"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="time"
                        value={row.startTime ?? ''}
                        onChange={(e) => updateRow(idx, 'startTime', e.target.value)}
                        className="border border-border px-2 py-1.5 outline-none focus:border-foreground"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="time"
                        value={row.endTime ?? ''}
                        onChange={(e) => updateRow(idx, 'endTime', e.target.value)}
                        className="border border-border px-2 py-1.5 outline-none focus:border-foreground"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <select
                        value={row.durationHours}
                        onChange={(e) => updateRow(idx, 'durationHours', e.target.value)}
                        className="border border-border px-2 py-1.5 outline-none focus:border-foreground"
                      >
                        <option value={4}>4s</option>
                        <option value={8}>8s</option>
                      </select>
                    </td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        aria-label="Satırı sil"
                        className="p-1 text-muted-foreground transition hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handlePublish(true)}
            disabled={loading || parsedRows.length === 0}
            className="btn-primary"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Yayınla
          </button>
          <button
            type="button"
            onClick={() => handlePublish(false)}
            disabled={loading}
            className="btn-secondary"
          >
            Taslak kaydet
          </button>
          <a href="/cizelge" className="zara-eyebrow ml-auto transition hover:text-foreground">
            Siteyi gör →
          </a>
        </div>
      </AdminSection>
    </AdminShell>
  );
}
