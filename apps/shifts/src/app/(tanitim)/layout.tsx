import type { Metadata } from 'next';
import Link from 'next/link';
import { CookieConsent } from '@/components/cookie-consent';
import { PUBLIC_NAV } from '@/lib/public-pages';

const ADSENSE_CLIENT = 'ca-pub-1078922449121801';

export const metadata: Metadata = {
  robots: { index: true, follow: true },
  other: { 'google-adsense-account': ADSENSE_CLIENT },
};

/** Reklam betiğinden önce çalışır: onay yoksa kişiselleştirilmemiş reklam istenir. */
const CONSENT_SCRIPT = `(function(){var c=null;try{c=localStorage.getItem('bisicab-cookie-consent')}catch(e){}
(window.adsbygoogle=window.adsbygoogle||[]).requestNonPersonalizedAds=c==='accepted'?0:1})()`;

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <script dangerouslySetInnerHTML={{ __html: CONSENT_SCRIPT }} />
      <script
        async
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
        crossOrigin="anonymous"
      />

      <header className="bg-surface text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/" className="py-2 text-xl font-extrabold tracking-tight">
            <span className="text-brand">Bisi</span>Cab
          </Link>
          {/* Bilerek <a>: tam sayfa yüklenir, reklam betiği sürücü bölümüne taşınmaz. */}
          <a
            href="/cizelge"
            className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-brand-dark hover:bg-brand-light md:order-last"
          >
            Sürücü girişi
          </a>
          <nav aria-label="Ana menü" className="flex w-full flex-wrap gap-x-5 md:w-auto">
            {PUBLIC_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="py-2 text-sm font-semibold text-white/80 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="w-full flex-1 px-4 py-8 sm:px-6 sm:py-12">{children}</main>

      <footer className="border-t border-border bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted-foreground sm:px-6">
          <p>BisiCab · Alsancak Limanı – Konak Saat Kulesi, İzmir</p>
          <p className="flex gap-5">
            <Link href="/hakkinda" className="underline">
              Hakkında
            </Link>
            <Link href="/gizlilik" className="underline">
              Gizlilik ve çerezler
            </Link>
          </p>
        </div>
      </footer>
      <CookieConsent />
    </div>
  );
}
