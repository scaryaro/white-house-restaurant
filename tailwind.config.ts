import type { Config } from 'tailwindcss';

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), surface: v('surface'), raised: v('raised'), ink: v('ink'), muted: v('muted'),
        line: v('line'), accent: v('accent'), 'accent-ink': v('accent-ink'), brass: v('brass'), 'brass-ink': v('brass-ink'),
        sage: v('sage'), gold: v('gold'), 'gold-ink': v('gold-ink'), flame: v('flame'), 'flame-ink': v('flame-ink'),
        violet: v('violet'), 'violet-ink': v('violet-ink'), danger: v('danger'),
      },
      fontFamily: {
        display: ['"Playfair Display Variable"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { tightest: '-0.045em' },
      boxShadow: { soft: '0 1px 0 rgb(var(--line) / .6), 0 18px 40px -22px rgb(var(--ink) / .35)', glow: '0 0 0 1px rgb(var(--brass) / .5), 0 18px 60px -20px rgb(var(--brass) / .55)' },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        spin360: { to: { transform: 'rotate(360deg)' } },
        drift: { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(40px,-30px,0) scale(1.15)' } },
        shimmer: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
        pulseRing: { '0%': { boxShadow: '0 0 0 0 rgb(var(--brass) / .55)' }, '100%': { boxShadow: '0 0 0 18px rgb(var(--brass) / 0)' } },
      },
      animation: {
        marquee: 'marquee 38s linear infinite', spin360: 'spin360 28s linear infinite', drift: 'drift 18s ease-in-out infinite',
        shimmer: 'shimmer 2.2s linear infinite', pulseRing: 'pulseRing 1.6s ease-out infinite',
      },
    },
  },
  plugins: [],
};
export default config;
