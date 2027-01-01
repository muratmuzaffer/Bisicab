'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, type FormEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

const ADMIN_NAV = [
  { href: '/yonetim', label: 'Vardiya' },
  { href: '/yonetim/suruculer', label: 'Sürücüler' },
  { href: '/yonetim/teklifler', label: 'Pazar' },
  { href: '/yonetim/firsatlar', label: 'Fırsatlar' },
  { href: '/panel/admin', label: 'Biniş' },
];

/** Çerez hâlâ geçerliyse sayfa yenilendiğinde tekrar şifre sorulmaz */
export function useAdminSessionCheck(setAuthed: (value: boolean) => void) {
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/admin/auth', { cache: 'no-store' });
        const json = (await res.json()) as { authed?: boolean };
        if (!cancelled && json.authed) setAuthed(true);
      } catch {
        // oturum kontrolü başarısızsa şifre formu gösterilir
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setAuthed]);
}

export function AdminLogin({
  title,
  description,
  password,
  onPasswordChange,
  onSubmit,
  error,
  backHref = '/',
  backLabel = 'Siteye dön',
}: {
  title: string;
  description?: string;
  password: string;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  error?: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-6 py-16">
      <form onSubmit={onSubmit} className="w-full max-w-sm border border-border/70 p-8">
        <p className="zara-eyebrow">BisiCab</p>
        <h1 className="mt-3 text-sm tracking-zara-wide">{title}</h1>
        {description && (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{description}</p>
        )}

        <label className="mt-10 block">
          <span className="zara-eyebrow">Şifre</span>
          <input
            type="password"
            value={password}
            onChange={(event) => onPasswordChange(event.target.value)}
            autoComplete="current-password"
            autoFocus
            required
            className="input-field mt-1"
          />
        </label>

        {error && (
          <p className="mt-4 text-[10px] font-medium uppercase tracking-zara text-danger">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary mt-8 w-full">
          Giriş
        </button>

        <Link
          href={backHref}
          className="zara-eyebrow mt-6 block text-center transition hover:text-foreground"
        >
          {backLabel}
        </Link>
      </form>
    </div>
  );
}

export function AdminShell({
  title,
  maxWidth = 'max-w-5xl',
  children,
}: {
  title: string;
  maxWidth?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-white">
        <div
          className={cn(
            'mx-auto flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-5 py-4 sm:px-6',
            maxWidth
          )}
        >
          <div>
            <p className="zara-eyebrow">BisiCab Yönetim</p>
            <h1 className="mt-1 text-sm tracking-zara-wide">{title}</h1>
          </div>
          <nav className="-mb-px flex flex-wrap items-center gap-x-6 gap-y-2">
            {ADMIN_NAV.map((item) => {
              const active =
                item.href === '/yonetim' ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'border-b-2 pb-2 text-[10px] font-medium uppercase tracking-zara transition',
                    active
                      ? 'border-brand text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className={cn('mx-auto space-y-6 px-5 py-8 sm:px-6', maxWidth)}>{children}</main>
    </div>
  );
}

export function AdminSection({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border border-border/70 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xs tracking-zara-wide">{title}</h2>
        {action}
      </div>
      {description && (
        <p className="mt-3 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function AdminNotice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'success' | 'error';
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        'border-l-2 bg-white px-4 py-3 text-xs leading-relaxed',
        tone === 'success' && 'border-shift8 text-foreground',
        tone === 'error' && 'border-danger text-danger',
        tone === 'info' && 'border-border text-muted-foreground'
      )}
    >
      {children}
    </p>
  );
}
