/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eefafa', 100: '#d3f1f2', 200: '#a9e3e6', 300: '#73cdd2', 400: '#3fb0b8',
          500: '#1f939c', 600: '#0f7a83', 700: '#036f77', 800: '#0b5a61', 900: '#0d4b51',
        },
        ink: '#12262b',
        coral: { 400: '#ff7a85', 500: '#f0525f', 600: '#d93a48' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(10,50,56,.05), 0 8px 24px -8px rgba(10,50,56,.12)',
        pop: '0 20px 50px -12px rgba(10,50,56,.35)',
      },
      keyframes: {
        'fade-up': { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
        'slide-in': { from: { opacity: 0, transform: 'translateX(16px)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: { 'fade-up': 'fade-up .35s ease-out both', 'slide-in': 'slide-in .25s ease-out both' },
    },
  },
  plugins: [],
};
