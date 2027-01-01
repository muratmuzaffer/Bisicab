import type { Config } from 'tailwindcss';

/**
 * Tasarım sistemi: gece İzmir Körfezi.
 * Renkler ana görselden gelir: körfez laciverti zemin, sokak lambası sarısı vurgu.
 * Boşluklar 8'in katı, yazı 4 boyut (12 / 16 / 24 / 48), tek yazı ailesi.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    // 8 noktalı ızgara: her adım 8'in katına oturur.
    spacing: { px: '1px', '0': '0px', '0.5': '0px', '1': '8px', '1.5': '8px', '2': '8px', '2.5': '8px', '3': '16px', '3.5': '16px', '4': '16px', '5': '24px', '6': '24px', '7': '32px', '8': '32px', '9': '40px', '10': '40px', '11': '48px', '12': '48px', '14': '56px', '16': '64px', '20': '80px', '24': '96px', '28': '112px', '32': '128px', '36': '144px', '40': '160px', '44': '176px', '48': '192px', '52': '208px', '56': '224px', '60': '240px', '64': '256px', '72': '288px', '80': '320px', '96': '384px' },
    // Yazı ölçeği: küçük etiket, gövde, başlık, büyük başlık.
    fontSize: {
      xs: ['12px', '16px'],
      sm: ['16px', '24px'],
      base: ['16px', '24px'],
      lg: ['24px', '32px'],
      xl: ['24px', '32px'],
      '2xl': ['24px', '32px'],
      '3xl': ['48px', '48px'],
      '4xl': ['48px', '48px'],
      '5xl': ['48px', '48px'],
    },
    minHeight: ({ theme }: { theme: (k: string) => Record<string, string> }) => ({ ...theme('spacing'), screen: '100vh' }),
    borderRadius: { none: '0px', sm: '8px', DEFAULT: '8px', md: '8px', lg: '8px', xl: '16px', '2xl': '16px', '3xl': '24px', full: '9999px' },
    extend: {
      fontFamily: { sans: ['var(--font-sans)', 'system-ui', 'sans-serif'] },
      borderColor: { DEFAULT: '#2A3852' },
      colors: {
        border: '#2A3852',
        background: '#0A101C',
        foreground: '#F3F6FB',
        ink: '#0A101C',
        raised: '#131E32',
        muted: '#1C2942',
        'muted-foreground': '#A3B1C9',
        brand: { DEFAULT: '#FFC24A', light: '#FFD98A', deep: '#FFB23E' },
        canvas: '#0E1727',
        soft: '#1C2942',
        success: '#3FD6A0',
        danger: '#FF8A80',
        shift4: { DEFAULT: '#6EA8FF', light: '#1C2C46', muted: '#294064', dark: '#97C0FF' },
        shift8: { DEFAULT: '#3FD6A0', light: '#17313B', muted: '#1D4C4B', dark: '#75E1BB' },
        shiftSpecial: { DEFAULT: '#C08BFF', light: '#262846', muted: '#3E3864', dark: '#D2ABFF' },
        shiftS: { DEFAULT: '#FFB454', light: '#2E2D32', muted: '#4F4337', dark: '#FFC984' },
        shiftD: { DEFAULT: '#A99BFF', light: '#232A46', muted: '#393C64', dark: '#C1B7FF' },
        shiftB: { DEFAULT: '#FF9466', light: '#2E2A34', muted: '#4F3A3C', dark: '#FFB291' },
        shiftO: { DEFAULT: '#4CCFE6', light: '#183143', muted: '#204A5D', dark: '#7EDCED' },
        shiftBayram: { DEFAULT: '#FF8AC0', light: '#2E283F', muted: '#4F3853', dark: '#FFABD2' },
        shiftSStar: { DEFAULT: '#FF7FB8', light: '#2E273E', muted: '#4F3551', dark: '#FFA3CC' },
        shiftBStar: { DEFAULT: '#FF7D8E', light: '#2E2739', muted: '#4F3446', dark: '#FFA1AE' },
      },
      boxShadow: {
        card: '0 16px 40px rgba(3, 7, 16, 0.4)',
        elevated: '0 24px 64px rgba(3, 7, 16, 0.64)',
        // Ortam ışığı: yalnızca önemli öğelerde.
        glow: '0 0 32px rgba(255, 178, 62, 0.32)',
        inset: 'none',
      },
      backgroundImage: { mesh: 'none' },
      animation: { 'fade-in': 'fadeIn 0.3s ease-out', 'slide-up': 'fadeIn 0.3s ease-out' },
      keyframes: { fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } } },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
