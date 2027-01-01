import { cn } from '@/lib/utils';

/**
 * Sayfanın üst yarısını kenardan kenara kaplayan görsel: körfezin gece üstten görünüşü,
 * Alsancak Limanı'ndan (solda) Konak Saat Kulesi'ne (sağda) uzanan hat.
 * Alt kenarı sayfa zeminine karışır. `compact`, uygulama sayfalarındaki kısa hâlidir.
 */
export function NightBackdrop({ compact = false }: { compact?: boolean }) {
  return (
    <div aria-hidden className={cn('night-backdrop', compact && 'night-backdrop-compact')}>
      <picture>
        <source media="(min-width: 768px)" srcSet="/gorsel/gece-genis.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/gorsel/gece-dikey.webp" alt="" fetchPriority="high" decoding="async" />
      </picture>
    </div>
  );
}
