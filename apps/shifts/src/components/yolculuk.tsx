'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { BisicabCizim, bisicabHareket } from '@/components/bisicab-cizim';
import { Taksimetre } from '@/components/taksimetre';
import { HAT, kmToX } from '@/lib/hat';
import { cn } from '@/lib/utils';

const ORAN = 3200 / 600;

/**
 * Dokunulan durağa giden bisiklet ve onunla işleyen taksimetre. Her karede yalnızca
 * transform değişir; taksimetre metni km değiştikçe yenilenir.
 */
export function Yolculuk() {
  const sahne = useRef<HTMLDivElement>(null);
  const serit = useRef<HTMLDivElement>(null);
  const bisiklet = useRef<HTMLDivElement>(null);
  const cizim = useRef<SVGSVGElement>(null);
  const kare = useRef(0);
  const konum = useRef({ km: 0, sayac: 0, yon: 1, kaydir: 0 });
  const [sayac, setSayac] = useState(0);
  const [hedef, setHedef] = useState(0);
  const [yolda, setYolda] = useState(false);

  const ciz = useCallback(() => {
    const s = sahne.current;
    if (!s || !serit.current || !bisiklet.current) return;
    const k = konum.current;
    const en = s.clientHeight * ORAN;
    const x = kmToX(k.km) * en;
    k.kaydir = Math.max(0, Math.min(en - s.clientWidth, x - s.clientWidth / 2));
    serit.current.style.transform = `translate3d(${-k.kaydir}px,0,0)`;
    bisiklet.current.style.transform = `translate3d(${x - k.kaydir}px,0,0) translateX(-50%) scaleX(${k.yon})`;
    bisicabHareket(cizim.current, x * k.yon);
  }, []);

  useEffect(() => {
    ciz();
    const g = new ResizeObserver(ciz);
    if (sahne.current) g.observe(sahne.current);
    return () => {
      g.disconnect();
      cancelAnimationFrame(kare.current);
    };
  }, [ciz]);

  const git = (i: number) => {
    cancelAnimationFrame(kare.current);
    setHedef(i);
    const k = konum.current;
    const bas = k.km;
    const basSayac = k.sayac;
    const fark = HAT[i].km - bas;
    if (fark) k.yon = fark > 0 ? 1 : -1;
    const bitir = () => {
      k.km = HAT[i].km;
      k.sayac = basSayac + Math.abs(fark);
      setSayac(k.sayac);
      setYolda(false);
      ciz();
    };
    if (!fark || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return bitir();
    setYolda(true);
    const sure = 1200 + Math.abs(fark) * 1900;
    let t0 = 0;
    const adim = (t: number) => {
      t0 ||= t;
      const p = Math.min(1, (t - t0) / sure);
      if (p === 1) return bitir();
      const e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
      k.km = bas + fark * e;
      k.sayac = basSayac + Math.abs(fark) * e;
      setSayac(Math.round(k.sayac * 100) / 100);
      ciz();
      kare.current = requestAnimationFrame(adim);
    };
    kare.current = requestAnimationFrame(adim);
  };

  const sifirla = () => {
    cancelAnimationFrame(kare.current);
    konum.current.sayac = 0;
    setSayac(0);
    if (yolda) git(hedef);
  };

  // Simgenin kendisine dokunmak da durağı seçer (düğmelerin kısayolu).
  const sahneyeDokun = (e: React.MouseEvent) => {
    const s = sahne.current!;
    const x = (e.clientX - s.getBoundingClientRect().left + konum.current.kaydir) / (s.clientHeight * ORAN);
    git(HAT.reduce((en, d, i) => (Math.abs(d.x - x) < Math.abs(HAT[en].x - x) ? i : en), 0));
  };

  const durak = HAT[hedef];
  return (
    <div className="card overflow-hidden">
      <div
        ref={sahne}
        aria-hidden
        onClick={sahneyeDokun}
        className="relative h-64 cursor-pointer touch-manipulation overflow-hidden sm:h-80"
      >
        <div ref={serit} className="absolute inset-y-0 left-0 aspect-[16/3] will-change-transform">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gorsel/serit.webp" alt="" width={3200} height={600} loading="lazy" decoding="async" draggable={false} className="h-full w-full max-w-none" />
        </div>
        <div ref={bisiklet} className="absolute bottom-[19%] left-0 w-32 will-change-transform sm:w-40">
          <BisicabCizim ref={cizim} className="h-auto w-full" />
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-6">
        <div role="group" aria-label="Gidilecek durak" className="flex flex-wrap gap-2">
          {HAT.map((d, i) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={i === hedef}
              onClick={() => git(i)}
              className={cn(
                'min-h-12 rounded-xl border px-4 text-base font-medium transition active:scale-[0.97]',
                i === hedef
                  ? 'border-brand bg-brand text-ink'
                  : 'border-border bg-canvas text-foreground hover:border-brand/60',
              )}
            >
              {d.ad}
            </button>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          <Taksimetre km={sayac}>
            <button
              type="button"
              onClick={sifirla}
              disabled={sayac === 0}
              className="btn-ghost px-4"
              aria-label="Taksimetreyi sıfırla"
            >
              <RotateCcw className="h-4 w-4" aria-hidden /> Sıfırla
            </button>
          </Taksimetre>
          <div aria-live="polite" className="md:py-4">
            <p className="text-sm text-muted-foreground">{yolda ? 'Yoldayız, sıradaki durak' : 'Buradasınız'}</p>
            <h3 className="text-2xl font-bold">{durak.ad}</h3>
            <p className="mt-2 text-muted-foreground">{durak.ozet}</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Mesafeler duraklar arasında yaklaşık hesaplandı. Gerçek yolculukta tutarı bisikletteki taksimetre belirler.
        </p>
      </div>
    </div>
  );
}
