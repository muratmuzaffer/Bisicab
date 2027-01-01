import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Her ekranın tek ana bilgisi. `headline` sayfadaki en büyük yazıdır (48px);
 * `lead` onu adlandırır, `note` tamamlar.
 */
export function PageHero({
  lead,
  headline,
  note,
  actions,
  children,
  variant = 'hero',
  className,
}: {
  lead?: ReactNode;
  headline: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  /** tall: tanıtım sayfaları, alone: üst çubuğu olmayan giriş ekranları. */
  variant?: 'hero' | 'hero-tall' | 'hero-alone';
  className?: string;
}) {
  return (
    <section className={cn(variant, className)}>
      {lead && <p className="text-lg text-foreground">{lead}</p>}
      <h1 className="text-4xl">{headline}</h1>
      {note && <p className="mt-4 max-w-2xl text-base text-muted-foreground">{note}</p>}
      {actions && <div className="mt-6 flex flex-wrap gap-4">{actions}</div>}
      {children}
    </section>
  );
}
