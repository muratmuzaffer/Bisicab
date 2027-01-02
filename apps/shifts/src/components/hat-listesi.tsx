'use client';

import { useEffect, useRef, useState } from 'react';
import { calculateFare } from '@bisicab/shared';
import { HAT, kmYaz, tlYaz } from '@/lib/hat';

/** Sayfa kaydıkça taksimetre limandan ekrandaki durağa kadarki yolu yazar. */
export function HatListesi() {
  const [aktif, setAktif] = useState(0);
  const liste = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const g = new IntersectionObserver(
      (girdiler) => {
        for (const g of girdiler) if (g.isIntersecting) setAktif(Number((g.target as HTMLElement).dataset.sira));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    liste.current?.querySelectorAll('[data-sira]').forEach((e) => g.observe(e));
    return () => g.disconnect();
  }, []);

  const d = HAT[aktif];
  return (
    <div>
      <div className="sticky top-2 z-30 overflow-hidden rounded-2xl border border-white/15 bg-[#070B14] shadow-card">
        <div aria-hidden className="damali h-2" />
        <div className="flex items-center justify-between gap-4 px-4 py-2 sm:px-6">
          <p className="min-w-0 truncate font-semibold">{d.ad}</p>
          <p className="led shrink-0 font-semibold">
            {kmYaz(d.km)} km, {tlYaz(calculateFare(d.km).total)} TL
          </p>
        </div>
        <div className="h-1 bg-muted">
          <div
            className="h-full origin-left bg-brand transition-transform duration-500"
            style={{ transform: `scaleX(${d.km / HAT[HAT.length - 1].km})` }}
          />
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Limandan binerseniz taksimetrenin yaklaşık yazacağı tutar. Sayfayı kaydırdıkça ilerler.
      </p>

      <ol ref={liste} className="mt-8 space-y-14">
        {HAT.map((s, i) => (
          <li key={s.id} id={s.id} data-sira={i} className="grid items-center gap-6 md:grid-cols-2 md:gap-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.gorsel}
              alt={`${s.ad}, gece görünümü (çizim)`}
              width={960}
              height={720}
              loading={i ? 'lazy' : 'eager'}
              decoding="async"
              className={`h-auto w-full rounded-2xl border border-border ${i % 2 ? 'md:order-last' : ''}`}
            />
            <div>
              <h2 className="text-2xl font-bold">{s.ad}</h2>
              <p className="mt-3 text-muted-foreground">{s.metin}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
