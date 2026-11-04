/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#06154C',
          'navy-dark': '#040E33',
          'navy-light': '#0B2275',
          orange: '#F5691C',
          'orange-hover': '#DC5810',
          'orange-light': '#FFF3EB',
          royal: '#2563EB',
          'royal-hover': '#1D4ED8',
          purple: '#8D87DC',
          bg: '#F8FAFC',
          card: '#FFFFFF',
          border: '#E2E8F0',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
