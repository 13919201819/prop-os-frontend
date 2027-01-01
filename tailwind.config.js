/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        slate: {
          850: '#131c2e',
        },
        brand: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bae0fd',
          300: '#7cc8fc',
          400: '#36abfa',
          500: '#0c8ee9',
          600: '#0070c7',
          700: '#0159a2',
          800: '#064c86',
          900: '#0b4070',
          950: '#07284a',
        },
        gold: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        }
      },
      fontFamily: {
        sans: ['Poppins', 'system-ui', '-apple-system', 'sans-serif'],
      },
      // Explicit 8-point grid spacing & radius scale (8px multiples)
      spacing: {
        g1: '8px',
        g2: '16px',
        g3: '24px',
        g4: '32px',
        g5: '40px',
        g6: '48px',
        g8: '64px',
        g10: '80px',
        g12: '96px',
      },
      borderRadius: {
        '8pt-sm': '8px',
        '8pt-md': '16px',
        '8pt-lg': '24px',
      },
    },
  },
  plugins: [],
}
