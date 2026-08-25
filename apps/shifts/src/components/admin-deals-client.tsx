'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Gift,
  Loader2,
  Lock,
  Trash2,
} from 'lucide-react';
import type { AdminDealRequestRow, DealPublic } from '@/lib/deal-types';

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminDealsClient() {
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState('');
  const [requests, setRequests] = useState<AdminDealRequestRow[]>([]);
  const [deals, setDeals] = useState<DealPublic[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [migrationHint, setMigrationHint] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/deal-requests', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthed(false);
        setRequests([]);
        setDeals([]);
        return;
      }
      const json = (await res.json()) as {
        error?: string;
        requests?: AdminDealRequestRow[];
        deals?: DealPublic[];
        needsMigration?: boolean;
        migrationHint?: string | null;
      };
      if (!res.ok) throw new Error(json.error ?? 'Yüklenemedi');
      setAuthed(true);
      setRequests(json.requests ?? []);
      setDeals(json.deals ?? []);
      setMigrationHint(json.needsMigration ? (json.migrationHint ?? '') : '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Giriş başarısız');
      setPassword('');
      await loadAll();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Giriş başarısız');
    }
  };

  const deleteRequest = async (dealId: string, requestId: string) => {
    if (!confirm('Bu talebi silmek istiyor musunuz?')) return;
    setBusyId(requestId);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/admin/deal-requests', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dealId, requestId }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Silinemedi');
      setMessage('Talep silindi');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Silinemedi');
    } finally {
      setBusyId(null);
    }
  };

  const toggleDeal = async (dealId: string, status: 'open' | 'closed') => {
    setBusyId(dealId);
    setError('');
    try {
      const res = await fetch('/api/admin/deal-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dealId, status }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        const msg = json.error ?? 'Güncellenemedi';
        if (/shift_deals|schema cache|0027/i.test(msg)) {
          throw new Error(
            'Fırsatlar tablosu yok. Supabase SQL Editor’da 0027_shift_deals.sql çalıştırın; sonra Yenile’ye basın.'
          );
        }
        throw new Error(msg);
      }
      setMessage(status === 'closed' ? 'Fırsat kapatıldı' : 'Fırsat açıldı');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Güncellenemedi');
    } finally {
      setBusyId(null);
    }
  };

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <form onSubmit={handleLogin} className="card w-full max-w-md space-y-4 p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/15">
            <Lock className="h-6 w-6 text-brand-dark" />
          </div>
          <h1 className="text-center text-xl font-bold">Fırsat talepleri</h1>
          <p className="text-center text-sm text-muted-foreground">Yönetici girişi gerekli</p>
          <input
            type="password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Şifre"
            autoFocus
          />
          {authError && <p className="text-sm text-danger">{authError}</p>}
          <button type="submit" className="btn-primary w-full">
            Giriş
          </button>
          <Link href="/yonetim" className="block text-center text-sm text-muted-foreground hover:underline">
            Yönetime dön
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-brand-dark px-6 py-4 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold">
            <span className="text-brand">Bisi</span>Cab Fırsat Yönetimi
          </h1>
          <nav className="flex flex-wrap gap-2 text-sm font-semibold">
            <Link href="/yonetim" className="rounded-lg px-3 py-1.5 text-white/80 hover:bg-white/10">
              Yönetim
            </Link>
            <Link
              href="/yonetim/suruculer"
              className="rounded-lg px-3 py-1.5 text-white/80 hover:bg-white/10"
            >
              Sürücüler
            </Link>
            <Link
              href="/yonetim/teklifler"
              className="rounded-lg px-3 py-1.5 text-white/80 hover:bg-white/10"
            >
              Pazar
            </Link>
            <Link href="/yonetim/firsatlar" className="rounded-lg bg-brand px-3 py-1.5 text-brand-dark">
              Fırsatlar
            </Link>
            <Link href="/firsatlar" className="rounded-lg px-3 py-1.5 text-white/80 hover:bg-white/10">
              Site
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 p-6">
        {migrationHint && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <p className="font-bold">Veritabanı tablosu eksik</p>
            <p className="mt-1">{migrationHint}</p>
          </div>
        )}
        {message && (
          <div className="flex items-center gap-2 rounded-xl bg-shift8-light px-4 py-3 text-shift8-dark">
            <CheckCircle2 className="h-5 w-5" />
            {message}
          </div>
        )}
        {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-danger">{error}</div>}

        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-brand-dark" />
              <h2 className="font-bold">Açık / kapalı fırsatlar</h2>
            </div>
            <button type="button" className="btn-secondary text-sm" onClick={() => void loadAll()}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Yenile'}
            </button>
          </div>
          <ul className="divide-y divide-border">
            {deals.map((deal) => (
              <li key={deal.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">
                    {deal.title}{' '}
                    <span className="text-sm font-normal text-muted-foreground">
                      · {deal.storeName} · {deal.discountLabel}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {deal.requestCount} talep · {deal.status === 'open' ? 'Açık' : 'Kapalı'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyId === deal.id}
                  className="btn-secondary text-sm"
                  onClick={() =>
                    void toggleDeal(deal.id, deal.status === 'open' ? 'closed' : 'open')
                  }
                >
                  {deal.status === 'open' ? 'Kapat' : 'Aç'}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-border px-5 py-4 sm:px-6">
            <h2 className="font-bold">Gelen talepler (tam içerik)</h2>
            <p className="text-sm text-muted-foreground">
              Ürün linki ve adres yalnızca burada görünür.
            </p>
          </div>
          {requests.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Henüz talep yok.</p>
          ) : (
            <ul className="divide-y divide-border">
              {requests.map((row) => (
                <li key={row.requestId} className="space-y-2 px-5 py-4 sm:px-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-bold">{row.requesterName}</p>
                      <p className="text-sm text-muted-foreground">
                        {row.dealTitle} · {row.storeName} · {row.discountLabel}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatWhen(row.createdAt)}</p>
                    </div>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-danger hover:bg-red-50"
                      disabled={busyId === row.requestId}
                      onClick={() => void deleteRequest(row.dealId, row.requestId)}
                    >
                      <Trash2 className="h-4 w-4" />
                      Sil
                    </button>
                  </div>
                  <a
                    href={row.productUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 break-all text-sm font-semibold text-shift4-dark hover:underline"
                  >
                    {row.productUrl}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                  <p className="rounded-xl bg-muted/70 px-3 py-2 text-sm whitespace-pre-wrap">
                    {row.address}
                  </p>
                  {row.note && (
                    <p className="text-sm text-muted-foreground">Not: {row.note}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
