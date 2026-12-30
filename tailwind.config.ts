import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
    './src/constants/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans Thai"', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#FFFDF0',
          100: '#FFF6C2',
          200: '#FFEB85',
          300: '#FFE047',
          400: '#FFD400',
          500: '#F2C200',
          600: '#C99700',
          700: '#8C6000',
          800: '#6B4800',
          900: '#4A3300',
          950: '#2B2623',
        },
      },
    },
  },
  plugins: [],
};

export default config;
