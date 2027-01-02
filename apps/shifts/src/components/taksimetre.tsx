import type { ReactNode } from 'react';
import { PRICING, calculateFare } from '@bisicab/shared';
import { kmYaz, tlYaz } from '@/lib/hat';

/** Bisikletteki yolcu ekranının karşılığı: tutar, mesafe ve başlangıç ücretinin kapsadığı yol. */
export function Taksimetre({ km, children }: { km: number; children?: ReactNode }) {
  const { total, distanceFee } = calculateFare(km);
  const dolu = Math.min(1, km / PRICING.FLAT_DISTANCE_KM);
  return (
    <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#070B14]">
      <div aria-hidden className="damali h-4" />
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-4 py-4 sm:px-6">
        <div>
          <p className="text-xs text-muted-foreground">Güncel tutar</p>
          <p className="led text-4xl font-semibold">
            {tlYaz(total)} <span className="text-lg">TL</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Gidilen mesafe</p>
          <p className="led text-lg font-semibold">{kmYaz(km)} km</p>
        </div>
        {children}
        <div className="w-full">
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full origin-left rounded-full bg-brand"
              style={{ transform: `scaleX(${dolu})` }}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {distanceFee > 0
              ? `Başlangıç ${PRICING.FLAT_FEE} TL + yola göre ${tlYaz(distanceFee)} TL`
              : `İlk ${kmYaz(PRICING.FLAT_DISTANCE_KM, 1)} km başlangıç ücretinin içinde`}
          </p>
        </div>
      </div>
    </div>
  );
}
