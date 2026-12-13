/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#0E1A2B', soft: '#44536A', faint: '#7B889C' },
        page: '#EEF1F7',
        stub: { DEFAULT: '#3346E0', dark: '#2433B5', tint: '#E5E8FC' },
        ok: { DEFAULT: '#0F8A6D', tint: '#DDF3EC' },
        warn: { DEFAULT: '#B45309', tint: '#FDEBD3' },
        bad: { DEFAULT: '#B42318', tint: '#FDE3E0' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
