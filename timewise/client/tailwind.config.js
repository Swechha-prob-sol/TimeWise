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
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        digital: ['"Share Tech Mono"', '"Courier New"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.04), 0 1px 1px rgb(0 0 0 / 0.03)',
        pop: '0 10px 30px -10px rgb(0 0 0 / 0.25)',
      },
      keyframes: {
        rise: { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        tick: { '0%': { opacity: 0.55, transform: 'translateY(-2px)' }, '100%': { opacity: 1, transform: 'none' } },
        pulseGlow: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.65 } },
      },
      animation: { rise: 'rise .25s ease-out both', tick: 'tick .25s ease-out', pulseGlow: 'pulseGlow 1.6s ease-in-out infinite' },
    },
  },
  plugins: [],
};
