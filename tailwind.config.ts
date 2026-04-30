import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Light, high-contrast palette for accessibility.
        // Class names stayed the same; the underlying values flipped to a light theme.
        bg: {
          DEFAULT: '#fbf7ec', // warm cream page background
          deep: '#f1ead4', // slightly deeper cream for inputs
          card: '#ffffff', // white cards for max contrast with text
          panel: '#fdf6e0', // light parchment panels
        },
        gold: {
          DEFAULT: '#a4842b', // primary gold — darkened so it's readable on light bg
          light: '#d4a843', // accent gold (highlights, borders)
          dark: '#5e4a13', // very dark gold for headings
        },
        // "parchment" historically meant the default text color of the app.
        // It is now a deep warm brown so it sits clearly on the cream background.
        parchment: '#2a1d08',
        ember: '#b3261e', // red — darkened for AA contrast on white
        emerald: '#147a39', // green — darkened for AA contrast on white
      },
      fontFamily: {
        sans: ['Heebo', 'system-ui', 'sans-serif'],
        title: ['"Frank Ruhl Libre"', 'serif'],
        rashi: ['"Noto Rashi Hebrew"', 'serif'],
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        pulseGold: { '0%,100%': { boxShadow: '0 0 0 0 rgba(212,168,67,0.7)' }, '50%': { boxShadow: '0 0 0 16px rgba(212,168,67,0)' } },
        shake: { '0%,100%': { transform: 'translateX(0)' }, '25%': { transform: 'translateX(-8px)' }, '75%': { transform: 'translateX(8px)' } },
        twinkle: { '0%,100%': { opacity: '0.2' }, '50%': { opacity: '1' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
      },
      animation: {
        fadeIn: 'fadeIn 0.4s ease-out',
        pulseGold: 'pulseGold 2s infinite',
        shake: 'shake 0.4s',
        twinkle: 'twinkle 3s infinite',
        float: 'float 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
