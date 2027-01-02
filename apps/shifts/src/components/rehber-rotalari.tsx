'use client';

import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Rota {
  id: 'sabah' | 'aksam';
  ad: string;
  baslik: string;
  adimlar: readonly (readonly [string, string])[];
}

export function RehberRotalari({ rotalar }: { rotalar: readonly Rota[] }) {
  const [secili, setSecili] = useState<Rota['id']>('sabah');
  return (
    <div>
      <div role="tablist" aria-label="Rota" className="grid grid-cols-2 gap-2 rounded-2xl border border-border bg-canvas p-2">
        {rotalar.map((r) => {
          const Simge = r.id === 'sabah' ? Sun : Moon;
          return (
            <button
              key={r.id}
              role="tab"
              type="button"
              id={`sekme-${r.id}`}
              aria-controls={`rota-${r.id}`}
              aria-selected={secili === r.id}
              onClick={() => setSecili(r.id)}
              className={cn(
                'flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 font-semibold transition',
                secili === r.id ? 'bg-brand text-ink' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Simge className="h-5 w-5" aria-hidden /> {r.ad}
            </button>
          );
        })}
      </div>
      {rotalar.map((r) => (
        <div
          key={r.id}
          role="tabpanel"
          id={`rota-${r.id}`}
          aria-labelledby={`sekme-${r.id}`}
          hidden={secili !== r.id}
          className="mt-8 animate-fade-in"
        >
          <h2 className="text-2xl font-bold">{r.baslik}</h2>
          <ol className="ml-2 mt-4 border-l-2 border-brand">
            {r.adimlar.map(([yer, metin]) => (
              <li
                key={yer}
                className="relative py-3 pl-6 before:absolute before:-left-2 before:top-5 before:h-4 before:w-4 before:-translate-x-px before:rounded-full before:bg-foreground before:content-['']"
              >
                <h3 className="font-bold">{yer}</h3>
                <p className="mt-1 text-muted-foreground">{metin}</p>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
