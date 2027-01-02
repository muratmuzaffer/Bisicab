import { forwardRef } from 'react';

const TEKER = { on: [136, 94], arka: [38, 94] } as const;

function Teker({ c, ad }: { c: readonly [number, number]; ad: string }) {
  return (
    <g transform={`translate(${c[0]} ${c[1]})`}>
      <g data-teker={ad}>
        <circle r="17" fill="none" stroke="#11182A" strokeWidth="6" />
        <circle r="20" fill="none" stroke="#7C88A3" strokeWidth="1" />
        {[0, 72, 144, 216, 288].map((a) => (
          <line key={a} x2="0" y2="-15" stroke="#9AA6BF" strokeWidth="2" transform={`rotate(${a})`} />
        ))}
        <circle r="4" fill="#C9D2E3" />
      </g>
    </g>
  );
}

/** Logodaki BisiCab’in yandan görünüşü; sağa bakar. Tekerler ve bacaklar dışarıdan döndürülür. */
export const BisicabCizim = forwardRef<SVGSVGElement, { className?: string }>(
  function BisicabCizim({ className }, ref) {
    return (
      <svg ref={ref} viewBox="0 0 164 116" className={className} aria-hidden>
        <defs>
          <pattern id="dama" width="16" height="16" patternUnits="userSpaceOnUse">
            <rect width="16" height="16" fill="#FFC42E" />
            <path d="M0 0h8v8H0zM8 8h8v8H8z" fill="#141B2B" />
          </pattern>
          <linearGradient id="far" x1="0" x2="1">
            <stop offset="0" stopColor="#FFE2A0" stopOpacity=".7" />
            <stop offset="1" stopColor="#FFE2A0" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx="86" cy="113" rx="74" ry="3" fill="#03060D" opacity=".55" />
        <path d="M134 50 L164 40 L164 74 L134 56Z" fill="url(#far)" />
        {/* arka bacak */}
        <path data-bacak="arka" fill="none" stroke="#2A3650" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        {/* kabin: sırt, koltuk, damalı yan */}
        <path d="M14 14 L24 12 L28 88 L18 88Z" fill="#1E2739" stroke="#4A5875" strokeWidth="1" />
        <path d="M24 42 q2 -8 12 -8 h30 q12 0 12 12 v22 H25Z" fill="#C8921F" />
        <path d="M26 56 h48 v12 H26Z" fill="#FFCF4A" />
        <path d="M22 52 h24 q10 0 10 10 v8 h22 v18 H22Z" fill="url(#dama)" />
        <path d="M56 70 h24 v18 H56Z" fill="#1E2739" />
        <path d="M22 52 h24 q10 0 10 10 v8 h24" fill="none" stroke="#141B2B" strokeWidth="3" />
        {/* tente */}
        <path d="M12 14 L20 8 L88 2 L92 8 L24 18Z" fill="#1E2739" stroke="#5A6886" strokeWidth="1" />
        {/* kadro */}
        <path d="M78 86 L100 90 M100 90 L128 54 M92 60 L100 90 M95 70 L127 58" stroke="#FFC42E" strokeWidth="6" strokeLinecap="round" />
        <path d="M128 50 L136 94" stroke="#C9D2E3" strokeWidth="4" strokeLinecap="round" />
        <path d="M84 56 q8 -4 16 1 l-3 4 h-10Z" fill="#141B2B" stroke="#4A5875" strokeWidth="1" />
        <path d="M128 52 L124 40 L114 40" fill="none" stroke="#141B2B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="132" cy="52" r="5" fill="#FFF3D0" stroke="#141B2B" strokeWidth="2" />
        <Teker c={TEKER.arka} ad="arka" />
        <Teker c={TEKER.on} ad="on" />
        <circle cx="100" cy="90" r="6" fill="#141B2B" stroke="#FFC42E" strokeWidth="2" />
        {/* sürücü */}
        <path data-bacak="on" fill="none" stroke="#3B4A6B" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M92 54 L99 30" stroke="#E8ECF2" strokeWidth="12" strokeLinecap="round" />
        <path d="M100 30 L108 42 L117 40" fill="none" stroke="#E8ECF2" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="104" cy="16" r="7" fill="#D9A27A" />
        <path d="M96 15 a8 8 0 0 1 16 -1 l3 1 h-12Z" fill="#141B2B" />
      </svg>
    );
  },
);

/** Gidilen yola (px) göre tekerleri ve pedal çeviren bacakları yerleştirir. */
export function bisicabHareket(svg: SVGSVGElement | null, yolPx: number) {
  if (!svg) return;
  const aci = (yolPx / 15) * (180 / Math.PI);
  svg.querySelectorAll('[data-teker]').forEach((t) => t.setAttribute('transform', `rotate(${aci})`));
  const pedal = (yolPx / 30) % (Math.PI * 2);
  for (const [ad, faz] of [['on', 0], ['arka', Math.PI]] as const) {
    const ayak = [100 + Math.cos(pedal + faz) * 9, 90 + Math.sin(pedal + faz) * 9];
    const kalca = [92, 56];
    const dx = ayak[0] - kalca[0];
    const dy = ayak[1] - kalca[1];
    const d = Math.hypot(dx, dy);
    const boy = 24;
    const h = Math.sqrt(Math.max(0, boy * boy - (d * d) / 4));
    // diz öne (sağa) bükülür
    const diz = [kalca[0] + dx / 2 + (dy / d) * h, kalca[1] + dy / 2 - (dx / d) * h];
    svg.querySelector(`[data-bacak="${ad}"]`)?.setAttribute('d', `M${kalca} L${diz} L${ayak} l5 1`);
  }
}
