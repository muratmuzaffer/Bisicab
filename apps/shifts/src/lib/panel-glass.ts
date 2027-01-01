import type { CSSProperties } from 'react';

/** Panel yüzey token'ları — gece zemini, ince çizgi. */
export const PANEL_INK = '#F3F6FB';
export const PANEL_INK_MUTED = '#A3B1C9';
export const PANEL_INK_FAINT = '#8493AD';
export const PANEL_GREEN = '#FFC24A';
export const PANEL_YELLOW = '#FDC70B';
export const PANEL_ORANGE = '#FF9501';
export const PANEL_PAGE_BG = '#131E32';

const HAIRLINE = '#2A3852';

export function panelGlass(opts: { pressed?: boolean; green?: boolean } = {}): CSSProperties {
  if (opts.pressed) {
    return {
      background: '#1C2942',
      border: `1px solid ${HAIRLINE}`,
      boxShadow: 'none',
    };
  }
  if (opts.green) {
    return {
      background: '#131E32',
      border: `1px solid ${PANEL_GREEN}`,
      boxShadow: 'none',
    };
  }
  return {
    background: '#131E32',
    border: `1px solid ${HAIRLINE}`,
    boxShadow: 'none',
  };
}

export function panelGlassPill(active: boolean): CSSProperties {
  if (active) {
    return {
      background: '#131E32',
      border: '1px solid #FFC24A',
      boxShadow: 'none',
    };
  }
  return {
    background: '#131E32',
    border: `1px solid ${HAIRLINE}`,
    boxShadow: 'none',
  };
}

export const PANEL_PRIMARY_SHADOW = 'none';
