'use client';

import { useState } from 'react';
import { Taksimetre } from '@/components/taksimetre';
import { HAT_KM, kmYaz } from '@/lib/hat';
import { cn } from '@/lib/utils';

const ENCOK = 8;
const HAZIR = [
  ['Kısa tur', 1],
  ['Hattın tamamı', Math.round(HAT_KM * 10) / 10],
  ['Gidiş dönüş', Math.round(HAT_KM * 20) / 10],
] as const;

/** Mesafeyi kaydırınca taksimetrenin ne yazacağını gösterir. */
export function UcretHesapla() {
  const [km, setKm] = useState(1);
  return (
    <div className="space-y-6">
      <Taksimetre km={km} />
      <div>
        <label htmlFor="mesafe" className="flex justify-between">
          <span>Kaç kilometre gideceksiniz?</span>
          <strong>{kmYaz(km, 1)} km</strong>
        </label>
        <input
          id="mesafe"
          type="range"
          min={0.1}
          max={ENCOK}
          step={0.1}
          value={km}
          onChange={(e) => setKm(Number(e.target.value))}
          aria-valuetext={`${kmYaz(km, 1)} kilometre`}
          className="kaydirici mt-2 w-full"
          style={{ ['--dolu' as string]: `${((km - 0.1) / (ENCOK - 0.1)) * 100}%` }}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {HAZIR.map(([ad, d]) => (
          <button
            key={ad}
            type="button"
            aria-pressed={km === d}
            onClick={() => setKm(d)}
            className={cn('btn-ghost', km === d && 'border-brand text-brand')}
          >
            {ad}, {kmYaz(d, d % 1 ? 1 : 0)} km
          </button>
        ))}
      </div>
    </div>
  );
}
