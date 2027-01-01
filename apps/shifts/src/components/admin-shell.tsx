'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, type FormEvent, type ReactNode } from 'react';
import { NightBackdrop } from '@/components/night-backdrop';
import { PageHero } from '@/components/page-hero';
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
    <div className="relative isolate px-4 pb-12">
      <NightBackdrop />
      <form onSubmit={onSubmit} className="mx-auto max-w-lg">
        <PageHero variant="hero-alone" lead="BisiCab yönetim" headline={title} note={description} />

        <div className="glass mt-6 rounded-2xl p-6">
        <label className="block">
          <span className="eyebrow">Şifre</span>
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
          <p className="mt-4 text-xs font-medium text-danger">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary mt-6 w-full">
          Giriş
        </button>

        <Link
          href={backHref}
          className="eyebrow mt-6 block text-center transition hover:text-foreground"
        >
          {backLabel}
        </Link>
        </div>
      </form>
    </div>
  );
}

export function AdminShell({
  title,
  headline,
  maxWidth = 'max-w-5xl',
  children,
}: {
  title: string;
  /** Sayfanın ana bilgisi (ör. "17 sürücü"); yoksa başlığın kendisi büyük yazılır. */
  headline?: string;
  maxWidth?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="relative isolate min-h-screen">
      <NightBackdrop compact />
      <header className="sticky top-2 z-30 px-2 sm:px-4">
        <nav
          className="glass scrollbar-hide mx-auto flex max-w-6xl gap-1 overflow-x-auto rounded-2xl p-1"
          aria-label="Yönetim menüsü"
        >
          {ADMIN_NAV.map((item) => {
            const active =
              item.href === '/yonetim' ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-10 flex-1 items-center justify-center rounded-lg px-2 text-xs transition sm:text-sm',
                  active
                    ? 'bg-white/10 font-semibold text-brand'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className={cn('mx-auto px-4 pb-12 sm:px-6', maxWidth)}>
        <PageHero lead={headline ? title : undefined} headline={headline ?? title} />
        <div className="mt-8 space-y-6">{children}</div>
      </main>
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
    <section className="card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg">{title}</h2>
        {action}
      </div>
      {description && (
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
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
        'rounded-2xl border bg-raised px-4 py-4 text-base',
        tone === 'success' && 'border-shift8 text-foreground',
        tone === 'error' && 'border-danger text-danger',
        tone === 'info' && 'border-border text-muted-foreground'
      )}
    >
      {children}
    </p>
  );
}
