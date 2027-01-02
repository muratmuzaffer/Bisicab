import { cn } from '@/lib/utils';

/**
 * Sayfanın üst yarısını kenardan kenara kaplayan görsel: körfezden gece Kordon. Soldan sağa
 * liman, Alsancak İskelesi, Gündoğdu, Cumhuriyet Meydanı, Pasaport (geniş ekranda),
 * Konak Pier ve Saat Kulesi; sarı çizgi bisiklet hattı.
 * Alt kenarı sayfa zeminine karışır. `compact`, uygulama sayfalarındaki kısa hâlidir.
 */
export function NightBackdrop({ compact = false }: { compact?: boolean }) {
  return (
    <div aria-hidden className={cn('night-backdrop', compact && 'night-backdrop-compact')}>
      <picture>
        <source media="(min-width: 768px)" srcSet="/gorsel/kordon-genis.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/gorsel/kordon-dikey.webp" alt="" fetchPriority="high" decoding="async" />
      </picture>
    </div>
  );
}
