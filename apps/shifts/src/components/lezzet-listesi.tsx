'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const ANAHTAR = 'bisicab-tadilanlar';

/** Tadılanları işaretleme listesi; yalnızca bu cihazda saklanır. */
export function LezzetListesi({ lezzetler }: { lezzetler: readonly (readonly [string, string])[] }) {
  const [tadilan, setTadilan] = useState<string[]>([]);

  useEffect(() => {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(ANAHTAR) ?? '[]');
      if (Array.isArray(v)) setTadilan(v.filter((a) => lezzetler.some(([ad]) => ad === a)));
    } catch {
      /* kayıt yoksa boş liste */
    }
  }, [lezzetler]);

  const degistir = (ad: string) => {
    const yeni = tadilan.includes(ad) ? tadilan.filter((a) => a !== ad) : [...tadilan, ad];
    setTadilan(yeni);
    try {
      localStorage.setItem(ANAHTAR, JSON.stringify(yeni));
    } catch {
      /* depolama kapalıysa yalnızca bu sayfada kalır */
    }
  };

  return (
    <div>
      <p aria-live="polite" className="text-muted-foreground">
        {tadilan.length === lezzetler.length
          ? 'Hepsini tattınız. Afiyet olsun!'
          : tadilan.length
            ? `${lezzetler.length} lezzetten ${tadilan.length} tanesini tattınız.`
            : 'Tattıklarınıza dokunup işaretleyin.'}
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {lezzetler.map(([ad, metin]) => {
          const var_ = tadilan.includes(ad);
          return (
            <button
              key={ad}
              type="button"
              aria-pressed={var_}
              onClick={() => degistir(ad)}
              className={cn(
                'card flex gap-4 p-4 text-left transition active:scale-[0.98]',
                var_ ? 'border-brand' : 'hover:border-brand/50',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition',
                  var_ ? 'border-brand bg-brand text-ink' : 'border-border text-transparent',
                )}
              >
                <Check className="h-5 w-5" strokeWidth={3} />
              </span>
              <span>
                <span className="block font-bold">{ad}</span>
                <span className="mt-1 block text-muted-foreground">{metin}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
