/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        frost: '#F3F6F2',
        snow: '#FFFFFF',
        cranberry: { DEFAULT: '#9E1B32', dark: '#7C1427', soft: '#F6E3E6' },
        pine: { DEFAULT: '#16432F', dark: '#0F3122', soft: '#DDE9E1' },
        foil: '#B8892B',
        ink: { DEFAULT: '#1C2420', soft: '#55605A' },
        line: '#D5DDD6',
      },
      fontFamily: {
        // Times New Roman donde exista; Tinos (misma métrica) en Android/Linux.
        display: ['"Times New Roman"', 'Tinos', 'Times', 'serif'],
        sans: ['Montserrat', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        tag: '0 1px 0 #D5DDD6, 0 10px 24px -14px rgba(22, 67, 47, 0.45)',
      },
    },
  },
  plugins: [],
};
