'use client';

import { useMemo, useState } from 'react';
import {
  ExternalLink,
  Gift,
  Loader2,
  Plus,
  Send,
  Store,
  Tag,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { useDriverIdentity } from '@/components/driver-identity';
import type { CreateDealInput, DealPublic } from '@/lib/deal-types';
import { cn, formatDateTr } from '@/lib/utils';

interface DealClientProps {
  initialDeals: DealPublic[];
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DealClient({ initialDeals }: DealClientProps) {
  const { name: myName } = useDriverIdentity();
  const [deals, setDeals] = useState(initialDeals);
  const [showCreate, setShowCreate] = useState(false);
  const [activeDealId, setActiveDealId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [storeName, setStoreName] = useState('');
  const [discountLabel, setDiscountLabel] = useState('');
  const [description, setDescription] = useState('');
  const [storeUrl, setStoreUrl] = useState('');

  const [productUrl, setProductUrl] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');

  const openDeals = useMemo(
    () => deals.filter((deal) => deal.status === 'open'),
    [deals]
  );
  const activeDeal = deals.find((deal) => deal.id === activeDealId) ?? null;

  const resetCreate = () => {
    setTitle('');
    setStoreName('');
    setDiscountLabel('');
    setDescription('');
    setStoreUrl('');
  };

  const resetRequest = () => {
    setProductUrl('');
    setAddress('');
    setNote('');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myName.trim()) {
      setError('Önce isminizi seçin');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const payload: CreateDealInput = {
        title,
        storeName,
        discountLabel,
        description: description || null,
        storeUrl: storeUrl || null,
        createdByName: myName,
      };
      const res = await fetch('/api/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string; deal?: DealPublic };
      if (!res.ok || !json.deal) throw new Error(json.error ?? 'Kayıt başarısız');
      setDeals((prev) => [json.deal!, ...prev]);
      setShowCreate(false);
      resetCreate();
      setMessage('Fırsat eklendi');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDeal) return;
    if (!myName.trim()) {
      setError('Önce isminizi seçin');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch(`/api/deals/${activeDeal.id}/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requesterName: myName,
          productUrl,
          address,
          note: note || null,
        }),
      });
      const json = (await res.json()) as { error?: string; deal?: DealPublic };
      if (!res.ok || !json.deal) throw new Error(json.error ?? 'Talep gönderilemedi');
      setDeals((prev) => prev.map((deal) => (deal.id === json.deal!.id ? json.deal! : deal)));
      setActiveDealId(null);
      resetRequest();
      setMessage('Talebiniz admin’e iletildi');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title={
        <>
          <span className="text-brand">Bisi</span>Cab Fırsatlar
        </>
      }
      subtitle="Sürücülere indirim ve uygun ürün"
    >
      <section className="animate-slide-up mb-6">
        <div className="card overflow-hidden">
          <div className="bg-gradient-to-br from-brand/10 via-white to-shift8-light/30 px-5 py-5 sm:px-8 sm:py-6">
            <div className="flex items-start gap-3 sm:items-center sm:gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-brand-dark sm:h-12 sm:w-12">
                <Gift className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-dark/70">
                      Fırsat panosu
                    </p>
                    <h2 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                      İndirim ve uygun ürünler
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreate((v) => !v);
                      setActiveDealId(null);
                      setError('');
                    }}
                    className="btn-primary inline-flex w-full shrink-0 items-center justify-center gap-2 sm:w-auto"
                  >
                    <Plus className="h-4 w-4" />
                    Fırsat ekle
                  </button>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  Herkes fırsat ekleyebilir. Talep edince ürün linki ve adresiniz yalnızca admin’e
                  gider; burada sadece kimin talep ettiği görünür.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {message && (
        <div className="mb-4 rounded-xl bg-shift8-light px-4 py-3 text-sm font-medium text-shift8-dark">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</div>
      )}

      {showCreate && (
        <section className="card mb-6 p-5 sm:p-8">
          <h3 className="mb-4 text-lg font-bold">Yeni fırsat</h3>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold sm:col-span-2">
              Başlık
              <input
                className="input-field mt-1.5"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn. Zara’da sürücü indirimi"
                required
              />
            </label>
            <label className="block text-sm font-semibold">
              Mağaza / marka
              <input
                className="input-field mt-1.5"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Zara"
                required
              />
            </label>
            <label className="block text-sm font-semibold">
              İndirim
              <input
                className="input-field mt-1.5"
                value={discountLabel}
                onChange={(e) => setDiscountLabel(e.target.value)}
                placeholder="%15"
                required
              />
            </label>
            <label className="block text-sm font-semibold sm:col-span-2">
              Mağaza linki (isteğe bağlı)
              <input
                className="input-field mt-1.5"
                value={storeUrl}
                onChange={(e) => setStoreUrl(e.target.value)}
                placeholder="https://..."
                type="url"
              />
            </label>
            <label className="block text-sm font-semibold sm:col-span-2">
              Açıklama
              <textarea
                className="input-field mt-1.5 min-h-[96px]"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Kısa bilgi…"
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" disabled={loading} className="btn-primary inline-flex gap-2">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Yayınla
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setShowCreate(false);
                  resetCreate();
                }}
              >
                Vazgeç
              </button>
            </div>
          </form>
        </section>
      )}

      {activeDeal && (
        <section className="card mb-6 border-brand/30 p-5 sm:p-8">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-dark/70">Talep et</p>
              <h3 className="text-lg font-bold">{activeDeal.title}</h3>
              <p className="text-sm text-muted-foreground">
                {activeDeal.storeName} · {activeDeal.discountLabel}
              </p>
            </div>
            <button
              type="button"
              className="text-sm font-semibold text-muted-foreground hover:text-foreground"
              onClick={() => {
                setActiveDealId(null);
                resetRequest();
              }}
            >
              Kapat
            </button>
          </div>
          <p className="mb-4 rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
            Ürün linki ve adresiniz yalnızca yönetime iletilir. Listede sadece adınız görünür.
          </p>
          <form onSubmit={handleRequest} className="grid gap-4">
            <label className="block text-sm font-semibold">
              Ürün linki
              <input
                className="input-field mt-1.5"
                type="url"
                value={productUrl}
                onChange={(e) => setProductUrl(e.target.value)}
                placeholder="https://..."
                required
              />
            </label>
            <label className="block text-sm font-semibold">
              Ev / teslimat adresi
              <textarea
                className="input-field mt-1.5 min-h-[88px]"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Mahalle, sokak, bina, daire, ilçe…"
                required
              />
            </label>
            <label className="block text-sm font-semibold">
              Not (isteğe bağlı)
              <input
                className="input-field mt-1.5"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Beden, renk vb."
              />
            </label>
            <button type="submit" disabled={loading} className="btn-primary inline-flex w-fit gap-2">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Talebi gönder
            </button>
          </form>
        </section>
      )}

      <section className="space-y-4">
        {openDeals.length === 0 ? (
          <div className="card border-dashed p-10 text-center text-sm text-muted-foreground">
            Henüz açık fırsat yok. İlk fırsatı sen ekleyebilirsin.
          </div>
        ) : (
          openDeals.map((deal) => (
            <article key={deal.id} className="card overflow-hidden">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/15 px-2.5 py-1 text-xs font-bold text-brand-dark">
                      <Tag className="h-3.5 w-3.5" />
                      {deal.discountLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                      <Store className="h-3.5 w-3.5" />
                      {deal.storeName}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold tracking-tight">{deal.title}</h3>
                  {deal.description && (
                    <p className="mt-1.5 text-sm text-muted-foreground">{deal.description}</p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    Ekleyen: {deal.createdByName} · {formatDateTr(deal.createdAt.slice(0, 10))}
                  </p>
                  {deal.storeUrl && (
                    <a
                      href={deal.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-shift4-dark hover:underline"
                    >
                      Mağazaya git
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  className={cn(
                    'btn-primary shrink-0',
                    activeDealId === deal.id && 'opacity-70'
                  )}
                  onClick={() => {
                    setActiveDealId(deal.id);
                    setShowCreate(false);
                    setError('');
                    setMessage('');
                  }}
                >
                  Talep et
                </button>
              </div>

              <div className="border-t border-border/60 bg-canvas/50 px-5 py-4 sm:px-6">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <Users className="h-3.5 w-3.5" />
                  Talepler ({deal.requestCount})
                </div>
                {deal.requesters.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Henüz talep yok.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {deal.requesters.map((request) => (
                      <li
                        key={request.id}
                        className="rounded-full border border-border bg-white px-3 py-1.5 text-sm"
                        title={formatWhen(request.createdAt)}
                      >
                        <span className="font-semibold">{request.requesterName}</span>
                        <span className="ml-1.5 text-xs text-muted-foreground">talep etti</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Ürün ve adres bilgisi gizlidir; yalnızca yönetimde görünür.
                </p>
              </div>
            </article>
          ))
        )}
      </section>
    </AppShell>
  );
}
