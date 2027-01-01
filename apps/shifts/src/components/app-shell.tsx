'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { isNavActive } from '@/components/app-nav';
import { useNavFlags } from '@/components/nav-flags-provider';
import { useOptionalDriverIdentity } from '@/components/driver-identity';
import { DriverAvatar } from '@/components/driver-avatar';
import { cn } from '@/lib/utils';

interface AppShellProps {
  title: ReactNode;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  maxWidth?: '3xl' | '5xl' | '6xl';
  /** Liquid Glass (Bike Taxi Ride Data App) — panel / premium light chrome */
  variant?: 'default' | 'glass';
}

export function AppShell({
  title,
  subtitle,
  actions,
  children,
  maxWidth = '6xl',
  variant = 'default',
}: AppShellProps) {
  const pathname = usePathname();
  const identity = useOptionalDriverIdentity();
  const { items: navItems } = useNavFlags();
  const widthClass = {
    '3xl': 'max-w-3xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
  }[maxWidth];
  const navCount = navItems.length;
  const glass = variant === 'glass';
  const showNav = navCount > 0;

  return (
    <div
      className={cn(
        'flex min-h-screen flex-col bg-white md:pb-0',
        showNav ? 'pb-[calc(5rem+env(safe-area-inset-bottom,0px))]' : 'pb-0'
      )}
    >
      <header
        className={cn(
          'sticky top-0 z-40 border-b',
          glass ? 'border-black/10 bg-white' : 'border-border bg-white'
        )}
      >
        <div className={cn('mx-auto px-4 sm:px-6', widthClass)}>
          <div className="flex flex-col gap-4 py-4 sm:py-5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-sm font-normal uppercase tracking-zara-wide text-foreground sm:text-base">
                  {title}
                </h1>
                {subtitle && (
                  <p className="zara-eyebrow mt-1.5 truncate normal-case">{subtitle}</p>
                )}
              </div>

              {identity?.name && (
                <button
                  type="button"
                  onClick={identity.reopenWelcome}
                  className="inline-flex max-w-[50%] shrink-0 items-center gap-2 border border-border bg-white py-1 pl-1 pr-3 text-[10px] font-medium uppercase tracking-zara text-foreground transition hover:border-brand hover:bg-brand/10 sm:max-w-xs"
                  title="Profil"
                >
                  <DriverAvatar
                    name={identity.name}
                    avatarUrl={identity.avatarUrl}
                    size="sm"
                    className="!h-7 !w-7"
                  />
                  <span className="truncate">{identity.name}</span>
                </button>
              )}
            </div>

            {showNav && (
              <nav className="hidden md:block" aria-label="Ana menü">
                <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
                  {navItems.map((item) => {
                    const active = isNavActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          'border-b py-1 text-[11px] font-medium uppercase tracking-zara transition',
                          active
                            ? 'border-foreground text-foreground'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </nav>
            )}

            {actions && <div className="flex justify-start">{actions}</div>}
          </div>
        </div>
      </header>

      <main
        className={cn(
          'mx-auto w-full flex-1 px-4 sm:px-6',
          glass ? 'max-w-md py-8 sm:max-w-lg sm:py-10' : cn('py-8 sm:py-12', widthClass)
        )}
      >
        {children}
      </main>

      <footer className="border-t border-border py-6 text-center md:py-10">
        <p className="zara-eyebrow hidden md:block">BisiCab · İZULAŞ Alsancak Limanı – Konak Saat Kulesi</p>
        <Link href="/gizlilik" className="text-xs text-muted-foreground underline md:mt-2 md:inline-block">
          Gizlilik ve Çerez Politikası
        </Link>
      </footer>

      {showNav && (
        <nav
          className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-white pb-[env(safe-area-inset-bottom,0px)] md:hidden"
          aria-label="Mobil menü"
        >
          <div
            className="mx-auto grid max-w-lg px-1 py-1.5"
            style={{ gridTemplateColumns: `repeat(${navCount}, minmax(0, 1fr))` }}
          >
            {navItems.map((item) => {
              const active = isNavActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex min-h-[3.25rem] flex-col items-center justify-center gap-1 px-1 py-2 transition',
                    active ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
                  <span
                    className={cn(
                      'max-w-full truncate text-center text-[9px] font-medium uppercase tracking-zara leading-tight',
                      active ? 'text-foreground' : 'text-muted-foreground'
                    )}
                  >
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
