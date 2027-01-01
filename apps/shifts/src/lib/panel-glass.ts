import type { CSSProperties } from 'react';

/** Panel yüzey token'ları — Zara: düz beyaz, ince çizgi, gölge yok. Renkler korunur. */
export const PANEL_INK = '#000000';
export const PANEL_INK_MUTED = 'rgba(30,30,35,0.78)';
export const PANEL_INK_FAINT = 'rgba(30,30,35,0.45)';
export const PANEL_GREEN = '#4DAF51';
export const PANEL_YELLOW = '#FDC70B';
export const PANEL_ORANGE = '#FF9501';
export const PANEL_PAGE_BG = '#FFFFFF';

const HAIRLINE = '#D4DDD6';

export function panelGlass(opts: { pressed?: boolean; green?: boolean } = {}): CSSProperties {
  if (opts.pressed) {
    return {
      background: '#F2F2EF',
      border: `1px solid ${HAIRLINE}`,
      boxShadow: 'none',
    };
  }
  if (opts.green) {
    return {
      background: '#FFFFFF',
      border: `1px solid ${PANEL_GREEN}`,
      boxShadow: 'none',
    };
  }
  return {
    background: '#FFFFFF',
    border: `1px solid ${HAIRLINE}`,
    boxShadow: 'none',
  };
}

export function panelGlassPill(active: boolean): CSSProperties {
  if (active) {
    return {
      background: '#FFFFFF',
      border: `1px solid ${PANEL_INK}`,
      boxShadow: 'none',
    };
  }
  return {
    background: '#FFFFFF',
    border: `1px solid ${HAIRLINE}`,
    boxShadow: 'none',
  };
}

export const PANEL_PRIMARY_SHADOW = 'none';
