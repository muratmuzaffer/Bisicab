'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const CONSENT_KEY = 'bisicab-cookie-consent';
type Consent = 'accepted' | 'rejected';

declare global {
  interface Window {
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number };
  }
}

function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'accepted' || v === 'rejected' ? v : null;
  } catch {
    return null;
  }
}

function applyConsent(consent: Consent | null) {
  // Onay yoksa ya da reddedildiyse yalnızca kişiselleştirilmemiş reklam.
  const ads = (window.adsbygoogle = window.adsbygoogle || []);
  ads.requestNonPersonalizedAds = consent === 'accepted' ? 0 : 1;
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = readConsent();
    applyConsent(consent);
    setVisible(consent === null);
  }, []);

  function choose(consent: Consent) {
    try {
      localStorage.setItem(CONSENT_KEY, consent);
    } catch {
      /* depolama kapalıysa sadece bu oturum için */
    }
    applyConsent(consent);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Çerez bildirimi"
      className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] z-[60] mx-auto max-w-lg rounded-2xl border border-border bg-raised p-4 shadow-elevated md:bottom-4"
    >
      <p className="text-sm leading-relaxed text-foreground">
        Bu site, oturumunuzu açık tutmak için zorunlu çerezler ve Google reklamları için reklam
        çerezleri kullanır. Reddederseniz yalnızca kişiselleştirilmemiş reklamlar gösterilir.{' '}
        <Link href="/gizlilik" className="font-semibold underline">
          Gizlilik ve Çerez Politikası
        </Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn-secondary flex-1" onClick={() => choose('rejected')}>
          Reddet
        </button>
        <button type="button" className="btn-primary flex-1" onClick={() => choose('accepted')}>
          Kabul et
        </button>
      </div>
    </div>
  );
}
