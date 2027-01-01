import type { Metadata } from 'next';
import Link from 'next/link';
import { CookieConsent } from '@/components/cookie-consent';
import { NightBackdrop } from '@/components/night-backdrop';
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
    <div className="relative isolate flex min-h-screen flex-col">
      <NightBackdrop />
      <script dangerouslySetInnerHTML={{ __html: CONSENT_SCRIPT }} />
      <script
        async
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
        crossOrigin="anonymous"
      />

      <header className="z-40 px-2 pt-2 sm:px-4">
        <div className="glass mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 rounded-2xl p-2 pl-4">
          <Link href="/" className="text-lg font-bold">
            BisiCab
          </Link>
          {/* Bilerek <a>: tam sayfa yüklenir, reklam betiği sürücü bölümüne taşınmaz. */}
          <a href="/cizelge" className="btn-secondary min-h-10 px-4 md:order-last">
            Sürücü girişi
          </a>
          <nav aria-label="Ana menü" className="flex w-full flex-wrap gap-x-4 md:w-auto">
            {PUBLIC_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="py-2 text-base text-foreground hover:text-brand"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="w-full flex-1 px-4 pb-16 sm:px-6">{children}</main>

      <footer className="border-t border-border px-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-x-6 gap-y-2 py-6 text-sm text-muted-foreground">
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
