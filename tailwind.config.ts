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
        bg: {
          DEFAULT: '#1a1a2e',
          deep: '#0f0f1f',
          card: '#251f3d',
          panel: '#302b63',
        },
        gold: {
          DEFAULT: '#d4a843',
          light: '#f5cf6e',
          dark: '#a4842b',
        },
        parchment: '#f5e6c8',
        ember: '#ff6b6b',
        emerald: '#52c97a',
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
