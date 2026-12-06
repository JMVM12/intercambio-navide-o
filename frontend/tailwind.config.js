import { palette } from './src/palette.js';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: palette,
      fontFamily: {
        // Times New Roman donde exista; Tinos (misma métrica) en Android/Linux.
        display: ['"Times New Roman"', 'Tinos', 'Times', 'serif'],
        // Montserrat con respaldo ajustado a su ancho para que el texto no brinque al cargar.
        sans: ['Montserrat', '"Montserrat Fallback"', 'system-ui', 'sans-serif'],
      },
      spacing: {
        'safe-b': 'env(safe-area-inset-bottom)',
      },
      boxShadow: {
        lift: '0 1px 2px rgba(22, 67, 47, 0.06), 0 8px 24px -12px rgba(22, 67, 47, 0.25)',
        paper: '0 2px 4px rgba(28, 36, 32, 0.06), 0 24px 48px -20px rgba(28, 36, 32, 0.35)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
    },
  },
  plugins: [],
};
