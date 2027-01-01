'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Gavel,
  Loader2,
  Lock,
  Pencil,
  Store,
  Trash2,
} from 'lucide-react';
import type { AdminMarketOfferRow, ShiftMarketListing } from '@/lib/market-types';
import {
  formatPrice,
  marketMaxPrice,
  parsePriceInput,
  shiftLabel,
} from '@/lib/market-utils';
import { formatDateTr } from '@/lib/utils';

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusLabel(status: string): string {
  if (status === 'open') return 'Açık';
  if (status === 'sold') return 'Satıldı';
  return 'Kapandı';
}

function statusClass(status: string): string {
  if (status === 'open') {
    return 'rounded-full bg-shift8-light px-2 py-0.5 text-xs font-bold text-shift8-dark';
  }
  if (status === 'sold') {
    return 'rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700';
  }
  return 'rounded-full bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground';
}

export function AdminOffersClient() {
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState('');
  const [offers, setOffers] = useState<AdminMarketOfferRow[]>([]);
  const [listings, setListings] = useState<ShiftMarketListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingOfferId, setDeletingOfferId] = useState<string | null>(null);
  const [deletingListingId, setDeletingListingId] = useState<string | null>(null);
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [savingListingId, setSavingListingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [offersRes, listingsRes] = await Promise.all([
        fetch('/api/admin/market-offers'),
        fetch('/api/admin/market-listings'),
      ]);

      if (offersRes.status === 401 || listingsRes.status === 401) {
        setAuthed(false);
        setOffers([]);
        setListings([]);
        return;
      }

      const offersJson = (await offersRes.json()) as {
        error?: string;
        offers?: AdminMarketOfferRow[];
      };
      const listingsJson = (await listingsRes.json()) as {
        error?: string;
        listings?: ShiftMarketListing[];
      };

      if (!offersRes.ok) {
        setError(offersJson.error ?? 'Teklifler yüklenemedi');
        setOffers([]);
      } else {
        setOffers(offersJson.offers ?? []);
      }

      if (!listingsRes.ok) {
        setError(listingsJson.error ?? 'İlanlar yüklenemedi');
        setListings([]);
      } else {
        setListings(listingsJson.listings ?? []);
      }

      setAuthed(true);
    } catch {
      setError('Veriler yüklenemedi');
      setOffers([]);
      setListings([]);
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
      setAuthed(true);
      setPassword('');
      await loadAll();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Giriş başarısız');
    }
  };

  const handleDeleteOffer = async (row: AdminMarketOfferRow) => {
    if (
      !window.confirm(
        `${row.bidderName} — ${formatPrice(row.amount)} teklifini silmek istiyor musunuz?`
      )
    ) {
      return;
    }

    setDeletingOfferId(row.offerId);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/admin/market-offers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId: row.listingId, offerId: row.offerId }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Teklif silinemedi');
      setMessage('Teklif silindi.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Teklif silinemedi');
    } finally {
      setDeletingOfferId(null);
    }
  };

  const startEditPrice = (listing: ShiftMarketListing) => {
    setEditingListingId(listing.id);
    setEditPrice(String(listing.minPrice));
    setError('');
    setMessage('');
  };

  const handleSavePrice = async (listing: ShiftMarketListing) => {
    const minPrice = parsePriceInput(editPrice);
    if (minPrice === null) {
      setError('Geçerli bir fiyat girin');
      return;
    }

    setSavingListingId(listing.id);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/admin/market-listings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: listing.id, minPrice }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Fiyat güncellenemedi');
      setMessage(`Taban fiyat ${formatPrice(minPrice)} olarak güncellendi.`);
      setEditingListingId(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fiyat güncellenemedi');
    } finally {
      setSavingListingId(null);
    }
  };

  const handleDeleteListing = async (listing: ShiftMarketListing) => {
    if (
      !window.confirm(
        `${listing.sellerName} — ${formatDateTr(listing.shiftDate)} ilanını panodan kaldırmak istiyor musunuz?`
      )
    ) {
      return;
    }

    setDeletingListingId(listing.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/admin/market-listings', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: listing.id }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'İlan kaldırılamadı');
      setMessage('İlan kaldırıldı.');
      if (editingListingId === listing.id) setEditingListingId(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İlan kaldırılamadı');
    } finally {
      setDeletingListingId(null);
    }
  };

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-card"
        >
          <div className="mb-6 text-center">
            <Lock className="mx-auto mb-3 h-10 w-10 text-brand-dark" />
            <h1 className="text-xl font-bold">Pazar Yönetimi</h1>
            <p className="mt-1 text-sm text-muted-foreground">Yönetici girişi</p>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Şifre"
            className="mb-4 w-full rounded-xl border border-border px-4 py-3 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
          />
          {authError && <p className="mb-3 text-sm text-danger">{authError}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-brand-dark py-3 font-semibold text-brand hover:bg-surface"
          >
            Giriş
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-brand-dark px-6 py-4 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold">
            <span className="text-brand">Bisi</span>Cab · Pazar Yönetimi
          </h1>
          <nav className="flex flex-wrap gap-2 text-sm font-semibold">
            <Link
              href="/yonetim"
              className="rounded-lg px-3 py-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              Yönetim
            </Link>
            <Link
              href="/yonetim/suruculer"
              className="rounded-lg px-3 py-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              Sürücüler
            </Link>
            <Link
              href="/yonetim/teklifler"
              className="rounded-lg bg-brand px-3 py-1.5 text-brand-dark"
            >
              Pazar
            </Link>
            <Link
              href="/yonetim/firsatlar"
              className="rounded-lg px-3 py-1.5 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              Fırsatlar
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-6">
        {message && (
          <div className="flex items-center gap-2 rounded-xl bg-shift8-light px-4 py-3 text-shift8-dark">
            <CheckCircle2 className="h-5 w-5" />
            {message}
          </div>
        )}
        {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-danger">{error}</div>}

        <section className="rounded-2xl bg-white p-6 shadow-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Store className="h-5 w-5 text-brand-dark" />
              <h2 className="text-lg font-bold">İlanlar</h2>
              <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                {listings.length}
              </span>
            </div>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-canvas disabled:opacity-50"
            >
              {loading ? 'Yükleniyor…' : 'Yenile'}
            </button>
          </div>
          <p className="mb-4 text-sm text-muted-foreground">
            Taban fiyatı düzenleyebilir veya ilanı panodan kaldırabilirsiniz.
          </p>

          {listings.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {loading ? 'Yükleniyor…' : 'Henüz ilan yok.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-canvas/80 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5">Satıcı / vardiya</th>
                    <th className="px-3 py-2.5">Durum</th>
                    <th className="px-3 py-2.5">Taban</th>
                    <th className="px-3 py-2.5">Teklif</th>
                    <th className="px-3 py-2.5 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.map((listing) => {
                    const editing = editingListingId === listing.id;
                    const maxPrice = marketMaxPrice(listing.durationHours);
                    return (
                      <tr key={listing.id} className="border-t border-border/70">
                        <td className="px-3 py-3">
                          <p className="font-semibold">{listing.sellerName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTr(listing.shiftDate)} · {shiftLabel(listing)}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <span className={statusClass(listing.status)}>
                            {statusLabel(listing.status)}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          {editing ? (
                            <div className="space-y-1">
                              <input
                                type="number"
                                inputMode="decimal"
                                min={1}
                                max={maxPrice}
                                step="1"
                                value={editPrice}
                                onChange={(e) => setEditPrice(e.target.value)}
                                className="w-28 rounded-lg border border-border px-2 py-1.5 text-sm font-bold outline-none focus:border-brand"
                              />
                              <p className="text-[10px] text-muted-foreground">
                                max {formatPrice(maxPrice)}
                              </p>
                            </div>
                          ) : (
                            <span className="font-black">{formatPrice(listing.minPrice)}</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-xs text-muted-foreground">
                          {listing.offers.length} teklif
                          {listing.soldPrice != null && (
                            <span className="mt-0.5 block font-semibold text-foreground">
                              Satış {formatPrice(listing.soldPrice)}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {editing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleSavePrice(listing)}
                                  disabled={savingListingId === listing.id}
                                  className="inline-flex items-center gap-1 rounded-lg bg-brand-dark px-2.5 py-1.5 text-xs font-bold text-brand disabled:opacity-50"
                                >
                                  {savingListingId === listing.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  )}
                                  Kaydet
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingListingId(null)}
                                  className="rounded-lg px-2 py-1.5 text-xs font-semibold text-muted-foreground underline"
                                >
                                  Vazgeç
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => startEditPrice(listing)}
                                className="inline-flex items-center gap-1 rounded-lg border border-brand/40 bg-brand/10 px-2.5 py-1.5 text-xs font-bold text-brand-dark"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Fiyat
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteListing(listing)}
                              disabled={deletingListingId === listing.id}
                              className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-bold text-danger transition hover:bg-red-50 disabled:opacity-50"
                            >
                              {deletingListingId === listing.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                              Kaldır
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Gavel className="h-5 w-5 text-brand-dark" />
              <h2 className="text-lg font-bold">Teklifler</h2>
              <span className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                {offers.length}
              </span>
            </div>
          </div>
          <p className="mb-4 text-sm text-muted-foreground">
            Teklifleri yalnızca yönetici silebilir. Sürücü tarafında silme yok.
          </p>

          {offers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {loading ? 'Yükleniyor…' : 'Henüz teklif yok.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-canvas/80 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5">Zaman</th>
                    <th className="px-3 py-2.5">Teklif</th>
                    <th className="px-3 py-2.5">Veren</th>
                    <th className="px-3 py-2.5">Satıcı / vardiya</th>
                    <th className="px-3 py-2.5">İlan</th>
                    <th className="px-3 py-2.5 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {offers.map((row) => (
                    <tr key={row.offerId} className="border-t border-border/70">
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                        {formatWhen(row.createdAt)}
                      </td>
                      <td className="px-3 py-3 font-black">{formatPrice(row.amount)}</td>
                      <td className="px-3 py-3 font-semibold">{row.bidderName}</td>
                      <td className="px-3 py-3">
                        <p className="font-semibold">{row.sellerName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTr(row.shiftDate)} ·{' '}
                          {shiftLabel({
                            durationHours: row.durationHours,
                            slotLabel: row.slotLabel,
                            startTime: row.startTime,
                            endTime: row.endTime,
                          })}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Taban {formatPrice(row.minPrice)}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <span className={statusClass(row.listingStatus)}>
                          {statusLabel(row.listingStatus)}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteOffer(row)}
                          disabled={deletingOfferId === row.offerId}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-bold text-danger transition hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingOfferId === row.offerId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          Sil
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
