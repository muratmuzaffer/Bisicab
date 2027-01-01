'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Lock,
  Phone,
  Plus,
  RefreshCw,
  Trash2,
  UserRound,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface DriverAccountRow {
  id: string;
  phone: string;
  phoneDisplay: string;
  driverName: string;
  isActive: boolean;
  hasPassword: boolean;
  passwordPlain: string | null;
  passwordRequestedAt: string | null;
  passwordSetAt: string | null;
  createdAt: string;
}

interface PasswordRequestRow {
  id: string;
  phone: string;
  phoneDisplay: string;
  driverName: string | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
}

function randomPassword(length = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)]!;
  }
  return out;
}

export function AdminDriversClient() {
  const [adminPassword, setAdminPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState('');
  const [accounts, setAccounts] = useState<DriverAccountRow[]>([]);
  const [passwordRequests, setPasswordRequests] = useState<PasswordRequestRow[]>([]);
  const [driverNames, setDriverNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPassword, setDriverPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/drivers');
      if (res.status === 401) {
        setAuthed(false);
        setAccounts([]);
        setPasswordRequests([]);
        return;
      }
      const json = (await res.json()) as {
        error?: string;
        accounts?: DriverAccountRow[];
        passwordRequests?: PasswordRequestRow[];
      };
      if (!res.ok) {
        setError(json.error ?? 'Liste yüklenemedi');
        setAccounts([]);
        setPasswordRequests([]);
        return;
      }
      setAccounts(json.accounts ?? []);
      setPasswordRequests(json.passwordRequests ?? []);
      setAuthed(true);
    } catch {
      setError('Liste yüklenemedi');
      setAccounts([]);
      setPasswordRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDriverNames = useCallback(async () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    try {
      const res = await fetch(`/api/schedule?year=${year}&month=${month}`);
      const json = (await res.json()) as {
        data?: { entries?: Array<{ driverName?: string }> } | null;
      };
      const names = Array.from(
        new Set(
          (json.data?.entries ?? [])
            .map((e) => e.driverName?.trim())
            .filter((n): n is string => Boolean(n))
        )
      ).sort((a, b) => a.localeCompare(b, 'tr'));
      setDriverNames(names);
    } catch {
      setDriverNames([]);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    if (authed) void loadDriverNames();
  }, [authed, loadDriverNames]);

  useEffect(() => {
    if (!authed) return;
    const timer = window.setInterval(() => {
      void loadAccounts();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [authed, loadAccounts]);

  const unusedNames = useMemo(() => {
    const taken = new Set(accounts.map((a) => a.driverName.toLocaleLowerCase('tr')));
    return driverNames.filter((n) => !taken.has(n.toLocaleLowerCase('tr')));
  }, [accounts, driverNames]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Giriş başarısız');
      setAuthed(true);
      setAdminPassword('');
      await loadAccounts();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Giriş başarısız');
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Panoya kopyalandı.');
    } catch {
      setError('Kopyalanamadı — elle seçip kopyala.');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const password = driverPassword.trim();
    if (password.length < 6) {
      setError('Parola en az 6 karakter olmalı');
      return;
    }
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/admin/drivers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, driverName, password }),
      });
      const json = (await res.json()) as {
        error?: string;
        account?: DriverAccountRow;
      };
      if (!res.ok) throw new Error(json.error ?? 'Kayıt başarısız');
      setMessage(`${driverName.trim()} eklendi. Parola listede görünür.`);
      setPhone('');
      setDriverName('');
      setDriverPassword('');
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt başarısız');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (row: DriverAccountRow) => {
    setBusyId(row.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/admin/drivers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: row.id, isActive: !row.isActive }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Güncellenemedi');
      setMessage(
        !row.isActive
          ? `${row.driverName} hesabı etkinleştirildi.`
          : `${row.driverName} hesabı pasife alındı.`
      );
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Güncellenemedi');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetPassword = async (row: DriverAccountRow) => {
    const suggested = randomPassword();
    const entered = window.prompt(
      `${row.driverName} için yeni parola gir (en az 6 karakter):`,
      suggested
    );
    if (entered === null) return;
    const password = entered.trim();
    if (password.length < 6) {
      setError('Parola en az 6 karakter olmalı');
      return;
    }
    setBusyId(row.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/admin/drivers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: row.id, password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Parola güncellenemedi');
      setMessage(`${row.driverName} parolası güncellendi. Listede görünür.`);
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parola güncellenemedi');
    } finally {
      setBusyId(null);
    }
  };

  const handleFulfillRequest = async (req: PasswordRequestRow) => {
    const existing = accounts.find((a) => a.phone === req.phone);
    if (existing) {
      const suggested = randomPassword();
      const entered = window.prompt(
        `${req.phoneDisplay} — ${existing.driverName} için parola gir:`,
        suggested
      );
      if (entered === null) return;
      const password = entered.trim();
      if (password.length < 6) {
        setError('Parola en az 6 karakter olmalı');
        return;
      }
      setBusyId(req.id);
      setMessage('');
      setError('');
      try {
        const res = await fetch('/api/admin/drivers', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: existing.id, password }),
        });
        const json = (await res.json()) as { error?: string };
        if (!res.ok) throw new Error(json.error ?? 'Parola kaydedilemedi');
        await fetch('/api/admin/drivers', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requestId: req.id, resolvePasswordRequest: true }),
        });
        setMessage(
          `${existing.driverName} (${req.phoneDisplay}) parolası kaydedildi: ${password}`
        );
        await loadAccounts();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Parola kaydedilemedi');
      } finally {
        setBusyId(null);
      }
      return;
    }

    const name =
      window.prompt(
        `${req.phoneDisplay} kayıtlı değil. Çizelge adını gir:`,
        req.driverName ?? ''
      )?.trim() ?? '';
    if (!name) {
      setError('Çizelge adı gerekli');
      return;
    }
    const suggested = randomPassword();
    const entered = window.prompt(`${name} için parola gir:`, suggested);
    if (entered === null) return;
    const password = entered.trim();
    if (password.length < 6) {
      setError('Parola en az 6 karakter olmalı');
      return;
    }

    setBusyId(req.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/admin/drivers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: req.id,
          phone: req.phone,
          driverName: name,
          password,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Hesap oluşturulamadı');
      setMessage(`${name} (${req.phoneDisplay}) eklendi. Parola: ${password}`);
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hesap oluşturulamadı');
    } finally {
      setBusyId(null);
    }
  };

  const handleDismissRequest = async (req: PasswordRequestRow) => {
    setBusyId(req.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/admin/drivers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: req.id, resolvePasswordRequest: true }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Talep kapatılamadı');
      setMessage('Talep kapatıldı.');
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Talep kapatılamadı');
    } finally {
      setBusyId(null);
    }
  };

  const applyRequestToForm = (req: PasswordRequestRow) => {
    setPhone(req.phoneDisplay.startsWith('0') ? req.phoneDisplay.replace(/\s/g, '') : req.phone);
    setDriverName(req.driverName ?? '');
    setDriverPassword('');
    setMessage(`${req.phoneDisplay} forma alındı — parolayı yazıp Ekle.`);
  };

  const handleDelete = async (row: DriverAccountRow) => {
    if (
      !window.confirm(
        `${row.driverName} (${row.phoneDisplay}) hesabını silmek istiyor musunuz?`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/admin/drivers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: row.id }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? 'Silinemedi');
      setMessage('Hesap silindi.');
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Silinemedi');
    } finally {
      setBusyId(null);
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
            <h1 className="text-xl font-bold">Sürücü Hesapları</h1>
            <p className="mt-1 text-sm text-muted-foreground">Yönetici girişi</p>
          </div>
          <input
            type="password"
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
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
          <Link href="/yonetim" className="mt-4 block text-center text-sm text-muted-foreground hover:underline">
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
            <span className="text-brand">Bisi</span>Cab Sürücü Hesapları
          </h1>
          <nav className="flex flex-wrap gap-2 text-sm font-semibold">
            <Link href="/yonetim" className="rounded-lg px-3 py-1.5 text-white/80 hover:bg-white/10">
              Yönetim
            </Link>
            <Link
              href="/yonetim/suruculer"
              className="rounded-lg bg-brand px-3 py-1.5 text-brand-dark"
            >
              Sürücüler
            </Link>
            <Link
              href="/yonetim/teklifler"
              className="rounded-lg px-3 py-1.5 text-white/80 hover:bg-white/10"
            >
              Pazar
            </Link>
            <Link
              href="/yonetim/firsatlar"
              className="rounded-lg px-3 py-1.5 text-white/80 hover:bg-white/10"
            >
              Fırsatlar
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 p-6">
        {message && (
          <div className="flex items-center gap-2 rounded-xl bg-shift8-light px-4 py-3 text-shift8-dark">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</div>
        )}

        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <div className="mb-1 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-amber-900">
              Şifre talepleri ({passwordRequests.length})
            </h2>
            <button
              type="button"
              onClick={() => void loadAccounts()}
              className="text-sm font-semibold text-amber-900 underline"
            >
              Yenile
            </button>
          </div>
          <p className="mb-3 text-sm text-amber-900/80">
            Giriş ekranından “Şifrem yok” diyen sürücülerin adı ve numarası burada görünür.
          </p>
          {passwordRequests.length === 0 ? (
            <p className="rounded-xl bg-white/70 px-3 py-4 text-center text-sm text-muted-foreground">
              Açık talep yok.
            </p>
          ) : (
            <ul className="space-y-3">
              {passwordRequests.map((req) => (
                <li
                  key={req.id}
                  className="flex flex-col gap-2 rounded-xl bg-white/80 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-base font-bold text-foreground">
                      {req.driverName ?? 'İsim yazılmamış'}
                    </p>
                    <p className="font-mono text-sm font-semibold tracking-wide text-muted-foreground">
                      {req.phoneDisplay}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(req.createdAt).toLocaleString('tr-TR')}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleFulfillRequest(req)}
                      className="rounded-xl bg-brand-dark px-3 py-2 text-sm font-semibold text-brand disabled:opacity-50"
                    >
                      Parola belirle
                    </button>
                    <button
                      type="button"
                      onClick={() => applyRequestToForm(req)}
                      className="rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:bg-canvas"
                    >
                      Forma al
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleDismissRequest(req)}
                      className="rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:bg-canvas disabled:opacity-50"
                    >
                      Kapat
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5 shadow-card">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-bold">
            <Plus className="h-5 w-5 text-brand-dark" />
            Telefon + çizelge adı + parola
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Parolayı sen belirlersin; listede her zaman görünür. İsim çizelgedekiyle aynı olmalı.
          </p>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.1fr_1fr_1fr_auto]">
            <label className="text-sm font-bold">
              Telefon
              <input
                className="input-field mt-1.5"
                inputMode="tel"
                placeholder="05xx xxx xx xx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </label>
            <label className="text-sm font-bold">
              Çizelge adı
              <input
                className="input-field mt-1.5"
                list="driver-name-options"
                placeholder="Örn. Murat"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                required
              />
              <datalist id="driver-name-options">
                {unusedNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </label>
            <label className="text-sm font-bold">
              Parola (sen belirle)
              <div className="mt-1.5 flex gap-2">
                <input
                  className="input-field font-mono tracking-wider"
                  value={driverPassword}
                  onChange={(e) => setDriverPassword(e.target.value)}
                  placeholder="En az 6 karakter"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  title="Rastgele öner"
                  onClick={() => setDriverPassword(randomPassword())}
                  className="inline-flex shrink-0 items-center justify-center rounded-xl border border-border px-3 hover:bg-canvas"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary inline-flex w-full items-center justify-center gap-2"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Phone className="h-4 w-4" />}
                Ekle
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-border bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <UserRound className="h-5 w-5 text-brand-dark" />
              Kayıtlı hesaplar ({accounts.length})
            </h2>
            <button
              type="button"
              onClick={() => void loadAccounts()}
              className="text-sm font-semibold text-shift4-dark hover:underline"
            >
              Yenile
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-brand-dark" />
            </div>
          ) : accounts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Henüz sürücü hesabı yok.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {accounts.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-foreground">{row.driverName}</p>
                    <p className="text-sm text-muted-foreground">{row.phoneDisplay}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <code className="rounded-lg bg-canvas px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-foreground">
                        {row.passwordPlain ?? '— bilinmiyor'}
                      </code>
                      {row.passwordPlain && (
                        <button
                          type="button"
                          onClick={() => void copyText(row.passwordPlain!)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-shift4-dark hover:underline"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Kopyala
                        </button>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-xs font-semibold">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5',
                          row.isActive
                            ? 'bg-shift8-light text-shift8-dark'
                            : 'bg-muted text-muted-foreground'
                        )}
                      >
                        {row.isActive ? 'Aktif' : 'Pasif'}
                      </span>
                      {row.passwordRequestedAt && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                          Şifre talebi var
                        </span>
                      )}
                      {!row.passwordPlain && row.hasPassword && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                          Eski kayıt — sıfırla
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void handleResetPassword(row)}
                      className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:bg-canvas disabled:opacity-50"
                    >
                      <KeyRound className="h-4 w-4" />
                      Parola değiştir
                    </button>
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void toggleActive(row)}
                      className="rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:bg-canvas disabled:opacity-50"
                    >
                      {row.isActive ? 'Pasifleştir' : 'Aktifleştir'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => void handleDelete(row)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-danger hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Sil
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
