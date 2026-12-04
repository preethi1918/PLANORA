/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#faf8f5',
        elevated: '#fffdf9',
        subtle: '#f3f0ea',
        navy: {
          950: '#0b1322',
          900: '#111c33',
          800: '#1d2b45',
          600: '#46536b',
          500: '#637087',
          400: '#8792a6',
        },
        lime: {
          DEFAULT: '#84cc16',
          hover: '#73b710',
          soft: '#eef8d6',
          border: '#c5e384',
          ink: '#365314',
        },
      },
      fontFamily: {
        display: ['Manrope', 'DM Sans', 'system-ui', 'sans-serif'],
        sans: ['DM Sans', 'Manrope', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
