/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        subtle: 'rgb(var(--subtle) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        brand: { DEFAULT: 'rgb(var(--brand) / <alpha-value>)', soft: 'rgb(var(--brand-soft) / <alpha-value>)' },
        sakura: {
          50: '#fff1f2',
          100: '#ffe4e6',
          200: '#fecdd3',
          300: '#fda4af',
          400: '#fb7185',
          500: '#f43f5e',
          DEFAULT: '#fb7185',
          soft: '#fff1f4',
          petal: '#fbcfe8',
          deep: '#e11d48',
        },
        lavender: { DEFAULT: 'rgb(var(--lavender) / <alpha-value>)', soft: 'rgb(var(--lavender-soft) / <alpha-value>)' },
        skyish: { DEFAULT: 'rgb(var(--skyish) / <alpha-value>)', soft: 'rgb(var(--skyish-soft) / <alpha-value>)' },
        mint: { DEFAULT: 'rgb(var(--mint) / <alpha-value>)', soft: 'rgb(var(--mint-soft) / <alpha-value>)' },
        peach: { DEFAULT: 'rgb(var(--peach) / <alpha-value>)', soft: 'rgb(var(--peach-soft) / <alpha-value>)' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        digital: ['"Share Tech Mono"', '"Courier New"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: 'var(--shadow-clay)',
        clay: 'var(--shadow-clay)',
        'clay-hover': 'var(--shadow-clay-hover)',
        neu: 'var(--shadow-neu)',
        'neu-inset': 'var(--shadow-neu-inset)',
        glass: 'var(--shadow-glass)',
        pop: '0 18px 40px -12px rgb(30 41 59 / 0.22), 0 4px 12px -2px rgb(30 41 59 / 0.08)',
      },
      keyframes: {
        rise: { from: { opacity: 0, transform: 'translateY(8px) scale(0.99)' }, to: { opacity: 1, transform: 'none' } },
        tick: { '0%': { opacity: 0.5, transform: 'translateY(-2px)' }, '100%': { opacity: 1, transform: 'none' } },
        pulseGlow: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.72 } },
      },
      animation: {
        rise: 'rise .28s cubic-bezier(.22,1,.36,1) both',
        tick: 'tick .22s ease-out',
        pulseGlow: 'pulseGlow 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
