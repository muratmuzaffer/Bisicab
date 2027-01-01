'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { KeyRound, Loader2, Phone, Sparkles, User } from 'lucide-react';
import {
  clearStoredDriverName,
  clearStoredDriverPhone,
  readRememberPreference,
  readStoredDriverName,
  readStoredDriverPhone,
  writeRememberPreference,
  writeStoredDriverName,
  writeStoredDriverPhone,
} from '@/lib/driver-identity';
import { PUBLIC_PATHS } from '@/lib/public-pages';

interface DriverIdentityValue {
  name: string;
  phone: string | null;
  ready: boolean;
  authenticated: boolean;
  setName: (name: string) => void;
  reopenWelcome: () => void;
  logout: () => Promise<void>;
}

const DriverIdentityContext = createContext<DriverIdentityValue | null>(null);

export function useDriverIdentity(): DriverIdentityValue {
  const ctx = useContext(DriverIdentityContext);
  if (!ctx) {
    throw new Error('useDriverIdentity, DriverIdentityProvider içinde kullanılmalı');
  }
  return ctx;
}

export function useOptionalDriverIdentity(): DriverIdentityValue | null {
  return useContext(DriverIdentityContext);
}

const SKIP_PREFIXES = ['/yonetim', '/panel', ...PUBLIC_PATHS];

function shouldSkipGate(pathname: string): boolean {
  if (pathname === '/') return true;
  return SKIP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function DriverIdentityProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const skip = shouldSkipGate(pathname);

  const [name, setNameState] = useState('');
  const [phone, setPhone] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);

  const syncFromMe = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) {
        setAuthenticated(false);
        setPhone(null);
        return false;
      }
      const json = (await res.json()) as {
        authenticated?: boolean;
        driverName?: string;
        phone?: string;
      };
      if (!json.authenticated || !json.driverName) {
        setAuthenticated(false);
        setPhone(null);
        return false;
      }
      setNameState(json.driverName);
      writeStoredDriverName(json.driverName);
      setPhone(json.phone ?? null);
      setAuthenticated(true);
      return true;
    } catch {
      setAuthenticated(false);
      return false;
    }
  }, []);

  useEffect(() => {
    setNameState(readStoredDriverName());
    setHydrated(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setChecking(true);
    void syncFromMe().finally(() => {
      if (!cancelled) setChecking(false);
    });
    return () => {
      cancelled = true;
    };
  }, [syncFromMe]);

  const setName = useCallback((next: string) => {
    const trimmed = next.trim();
    setNameState(trimmed);
    writeStoredDriverName(trimmed);
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    clearStoredDriverName();
    // Telefonu hatırla tercihine göre bırak; çıkışta da numarayı doldurmak kolay olsun
    setNameState('');
    setPhone(null);
    setAuthenticated(false);
  }, []);

  const reopenWelcome = useCallback(() => {
    void logout();
  }, [logout]);

  const onAuthed = useCallback(
    async (driverName: string) => {
      setName(driverName);
      await fetch('/api/visits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driverName }),
      }).catch(() => undefined);
      // Sunucu, sayfa verisini ancak giriş yapılınca gönderir.
      window.location.reload();
    },
    [setName]
  );

  const value = useMemo(
    () => ({
      name,
      phone,
      ready: hydrated && !checking && (skip || (authenticated && Boolean(name))),
      authenticated,
      setName,
      reopenWelcome,
      logout,
    }),
    [
      name,
      phone,
      hydrated,
      checking,
      skip,
      authenticated,
      setName,
      reopenWelcome,
      logout,
    ]
  );

  const showGate = hydrated && !checking && !skip && !(authenticated && name);

  return (
    <DriverIdentityContext.Provider value={value}>
      {checking && !skip ? (
        <div className="flex min-h-screen items-center justify-center bg-mesh">
          <Loader2 className="h-8 w-8 animate-spin text-brand-dark" />
        </div>
      ) : showGate ? (
        <AuthGate onAuthed={onAuthed} />
      ) : (
        children
      )}
    </DriverIdentityContext.Provider>
  );
}

function AuthGate({
  onAuthed,
}: {
  onAuthed: (driverName: string, phone?: string) => void | Promise<void>;
}) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    setPhone(readStoredDriverPhone());
    setRememberMe(readRememberPreference());
  }, []);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError('');
    setInfo('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password, rememberMe }),
      });
      const json = (await res.json()) as {
        error?: string;
        driverName?: string;
        phone?: string;
      };
      if (!res.ok) throw new Error(json.error ?? 'Giriş başarısız');
      writeRememberPreference(rememberMe);
      if (rememberMe) {
        writeStoredDriverPhone(phone);
      } else {
        clearStoredDriverPhone();
      }
      await onAuthed(json.driverName!, json.phone);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş başarısız');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    const name = fullName.trim().replace(/\s+/g, ' ');
    if (!phone.trim()) {
      setError('Telefon numaranızı yazın.');
      return;
    }
    if (name.split(' ').filter(Boolean).length < 2) {
      setError('Çizelgedeki tam adınızı yazın (ad + soyad).');
      return;
    }
    setRequesting(true);
    try {
      const res = await fetch('/api/auth/request-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, driverName: name }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) throw new Error(json.error ?? 'Kayıt talebi gönderilemedi');
      setInfo(
        json.message ??
          'Kayıt talebiniz alındı. Yönetici hesabınızı açıp parolanızı size iletecek.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt talebi gönderilemedi');
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(ellipse 90% 55% at 50% -5%, rgba(245,197,24,0.35), transparent 55%), radial-gradient(ellipse 45% 35% at 0% 100%, rgba(5,150,105,0.12), transparent 50%), radial-gradient(ellipse 40% 30% at 100% 80%, rgba(14,165,233,0.1), transparent 45%), linear-gradient(180deg, #fffdf5 0%, #f4f6f8 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        aria-hidden
        style={{
          backgroundImage:
            'radial-gradient(rgba(15,23,42,0.06) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      <div className="relative w-full max-w-md animate-slide-up">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand shadow-glow">
            <Sparkles className="h-7 w-7 text-brand-dark" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-muted-foreground">
            BisiCab Vardiya
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-foreground">
            {mode === 'login' ? 'Hoş geldin' : 'Hesap oluştur'}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {mode === 'login'
              ? 'Telefon ve parolanla giriş yap.'
              : 'Tam adın ve telefonunla kayıt talebi gönder; yönetici hesabını açar.'}
          </p>
        </div>

        <div className="overflow-hidden rounded-[1.75rem] border border-border/70 bg-white/95 shadow-elevated backdrop-blur">
          <div className="grid grid-cols-2 border-b border-border/60 bg-canvas/70 p-1.5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                mode === 'login'
                  ? 'bg-white text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Giriş
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                mode === 'register'
                  ? 'bg-white text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Kaydol
            </button>
          </div>

          <div className="p-5 sm:p-7">
            {error && (
              <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-danger">{error}</div>
            )}
            {info && (
              <div className="mb-4 rounded-xl bg-shift8-light px-3 py-2 text-sm text-shift8-dark">
                {info}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <label className="block text-sm font-bold">
                  <span className="mb-2 flex items-center gap-2">
                    <Phone className="h-4 w-4 text-brand-dark" />
                    Telefon
                  </span>
                  <input
                    className="input-field"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="05xx xxx xx xx"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </label>
                <label className="block text-sm font-bold">
                  <span className="mb-2 flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-brand-dark" />
                    Parola
                  </span>
                  <input
                    className="input-field"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border/70 bg-canvas/50 px-3 py-3">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand-dark"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span className="text-sm font-bold text-foreground">Beni hatırla</span>
                </label>
                <button type="submit" disabled={loading} className="btn-primary w-full gap-2 py-3.5">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Giriş yap
                </button>
                <p className="text-center text-sm text-muted-foreground">
                  Hesabın yok mu?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-bold text-shift4-dark hover:underline"
                  >
                    Kaydol
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="rounded-2xl border border-brand/25 bg-brand/10 px-4 py-3 text-sm leading-relaxed text-foreground/90">
                  Çizelgede yazıldığı gibi <strong>tam adını</strong> gir (ad + soyad). Yönetici
                  hesabını onaylayıp parolanı sana iletecek.
                </div>
                <label className="block text-sm font-bold">
                  <span className="mb-2 flex items-center gap-2">
                    <User className="h-4 w-4 text-brand-dark" />
                    Tam adın (çizelgedeki)
                  </span>
                  <input
                    className="input-field"
                    autoComplete="name"
                    placeholder="Adın Soyadın"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </label>
                <label className="block text-sm font-bold">
                  <span className="mb-2 flex items-center gap-2">
                    <Phone className="h-4 w-4 text-brand-dark" />
                    Telefon
                  </span>
                  <input
                    className="input-field"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="05xx xxx xx xx"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </label>
                <button
                  type="submit"
                  disabled={requesting}
                  className="btn-primary w-full gap-2 py-3.5"
                >
                  {requesting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Kayıt talebi gönder
                </button>
                <p className="text-center text-xs leading-relaxed text-muted-foreground">
                  Parolan hazır olunca <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-bold text-shift4-dark hover:underline"
                  >
                    Giriş
                  </button>{' '}
                  sekmesinden telefon + parola ile girebilirsin.
                </p>
              </form>
            )}
          </div>
        </div>
        <p className="mt-6 text-center">
          <Link href="/gizlilik" className="text-xs font-semibold text-muted-foreground underline">
            Gizlilik ve Çerez Politikası
          </Link>
        </p>
      </div>
    </div>
  );
}
