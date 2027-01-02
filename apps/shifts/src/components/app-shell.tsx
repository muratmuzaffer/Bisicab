'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { isNavActive } from '@/components/app-nav';
import { useNavFlags } from '@/components/nav-flags-provider';
import { useOptionalDriverIdentity } from '@/components/driver-identity';
import { DriverAvatar } from '@/components/driver-avatar';
import { NightBackdrop } from '@/components/night-backdrop';
import { PageHero } from '@/components/page-hero';
import { cn } from '@/lib/utils';

interface AppShellProps {
  /** Ekranın tek ana bilgisi; sayfadaki en büyük yazı. */
  headline: ReactNode;
  /** Ana bilgiyi adlandıran satır. */
  lead?: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  /** Görselin üstünde, ana bilginin altında duran içerik. */
  hero?: ReactNode;
  children: ReactNode;
  maxWidth?: 'sm' | '3xl' | '6xl';
}

export function AppShell({
  headline,
  lead,
  note,
  actions,
  hero,
  children,
  maxWidth = '6xl',
}: AppShellProps) {
  const pathname = usePathname();
  const identity = useOptionalDriverIdentity();
  const { items: navItems } = useNavFlags();
  const widthClass = { sm: 'max-w-lg', '3xl': 'max-w-3xl', '6xl': 'max-w-6xl' }[maxWidth];
  const showNav = navItems.length > 0;

  return (
    <div
      className={cn(
        'relative isolate flex min-h-screen flex-col md:pb-0',
        showNav && 'pb-[calc(96px+env(safe-area-inset-bottom,0px))]'
      )}
    >
      <NightBackdrop compact />

      <header className="sticky top-2 z-40 px-2 sm:px-4">
        <div className="glass mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 rounded-2xl px-4">
          <span className="text-base font-bold">BisiCab</span>

          {showNav && (
            <nav className="hidden flex-1 md:flex lg:gap-2" aria-label="Ana menü">
              {navItems.map((item) => {
                const active = isNavActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'whitespace-nowrap rounded-lg px-2 py-2 text-base transition lg:px-4',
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
          )}

          {identity?.name && (
            <button
              type="button"
              onClick={identity.reopenWelcome}
              className="inline-flex min-h-10 min-w-0 max-w-[60%] items-center gap-2 rounded-full text-sm transition hover:text-brand sm:max-w-xs"
              title="Profil"
            >
              <span className="truncate">{identity.name}</span>
              <DriverAvatar name={identity.name} avatarUrl={identity.avatarUrl} size="sm" />
            </button>
          )}
        </div>
      </header>

      <main className={cn('mx-auto w-full flex-1 px-4 pb-12 sm:px-6', widthClass)}>
        <PageHero lead={lead} headline={headline} note={note} actions={actions}>
          {hero}
        </PageHero>
        <div className="mt-8">{children}</div>
      </main>

      <footer className="px-4 py-6 text-center text-xs text-muted-foreground">
        <Link href="/gizlilik" className="underline">
          Gizlilik ve Çerez Politikası
        </Link>
      </footer>

      {showNav && (
        <nav
          className="fixed inset-x-2 bottom-[calc(8px+env(safe-area-inset-bottom,0px))] z-50 md:hidden"
          aria-label="Mobil menü"
        >
          <div
            className="glass glass-deep mx-auto grid max-w-lg rounded-2xl p-1"
            style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
          >
            {navItems.map((item) => {
              const active = isNavActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-14 flex-col items-center justify-center rounded-lg transition',
                    active ? 'bg-white/10 text-brand' : 'text-muted-foreground'
                  )}
                >
                  <Icon className="h-6 w-6 shrink-0" strokeWidth={1.5} />
                  <span className="max-w-full truncate text-xs font-medium">
                    {item.shortLabel ?? item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
