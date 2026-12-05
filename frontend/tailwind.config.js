/** @type {import('tailwindcss').Config} */

// Agreed palette: deep navy, slate, muted teal (#19A7A0), warm brass (#C5A46D).
// Classification colors stay exact:
//   Negative / Class 0  #E5566B (red)
//   Positive / Class 1  #10B981 (green)
//   Non-significant / 2 #9AA3B2 (gray)
const accent = {
  50: '#ECFBFA',
  100: '#D2F4F2',
  200: '#B7E8E5',
  300: '#7AD6D1',
  400: '#3FC3BB',
  500: '#19A7A0',
  600: '#13827D',
  700: '#0F6864',
  800: '#0C5250',
  900: '#0A4140',
  950: '#062927',
};

const brass = {
  50: '#FBF7EF',
  100: '#F3EAD8',
  200: '#E8D9BC',
  300: '#D8BE92',
  400: '#C5A46D',
  500: '#AE8B52',
  600: '#8F7040',
  700: '#6F5732',
  800: '#4F3E24',
  900: '#332818',
  950: '#1F190F',
};

const negative = {
  50: '#FDF1F3',
  100: '#FBDDE2',
  200: '#F6B7C1',
  300: '#F08D9C',
  400: '#EA7183',
  500: '#E5566B',
  600: '#CF3F55',
  700: '#A92F43',
  800: '#7C2232',
  900: '#521722',
  950: '#2E0D14',
};

const positive = {
  50: '#ECFDF5',
  100: '#D1FAE5',
  200: '#A7F3D0',
  300: '#6EE7B7',
  400: '#34D399',
  500: '#10B981',
  600: '#059669',
  700: '#047857',
  800: '#065F46',
  900: '#064E3B',
  950: '#022C22',
};

const slateScale = {
  50: '#F8FAFC',
  100: '#F1F5F9',
  200: '#E2E8F0',
  300: '#CBD5E1',
  400: '#94A3B8',
  500: '#64748B',
  600: '#475569',
  700: '#334155',
  800: '#1E293B',
  900: '#0F172A',
  950: '#080E1A',
};

export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: 'rgb(var(--bg) / <alpha-value>)',
          surface: 'rgb(var(--surface) / <alpha-value>)',
          elevated: 'rgb(var(--elevated) / <alpha-value>)',
          subtle: 'rgb(var(--subtle) / <alpha-value>)',
          border: 'rgb(var(--line) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          muted: 'rgb(var(--muted) / <alpha-value>)',
          faint: 'rgb(var(--faint) / <alpha-value>)',
        },
        accent: {
          DEFAULT: accent[500],
          light: accent[300],
          hover: accent[600],
          dark: accent[700],
          muted: 'rgba(25, 167, 160, 0.14)',
          border: 'rgba(25, 167, 160, 0.38)',
          ...accent,
        },
        brass: {
          DEFAULT: brass[400],
          light: brass[300],
          hover: brass[500],
          dark: brass[600],
          muted: 'rgba(197, 164, 109, 0.14)',
          border: 'rgba(197, 164, 109, 0.38)',
          ...brass,
        },
        danger: {
          DEFAULT: negative[500],
          light: negative[300],
          muted: negative[500] + '24',
          border: 'rgba(229, 86, 107, 0.38)',
          ...negative,
        },
        safe: {
          DEFAULT: positive[500],
          light: positive[300],
          muted: positive[500] + '24',
          border: 'rgba(16, 185, 129, 0.38)',
          ...positive,
        },
        minor: {
          DEFAULT: brass[400],
          light: brass[300],
          muted: 'rgba(197, 164, 109, 0.14)',
          ...brass,
        },
        stone: {
          DEFAULT: 'rgb(var(--muted) / <alpha-value>)',
          light: 'rgb(var(--soft) / <alpha-value>)',
          dark: 'rgb(var(--faint) / <alpha-value>)',
          ...slateScale,
        },
      },
      fontFamily: {
        sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        serif: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        editorial: '0.16em',
      },
    },
  },
  plugins: [],
};
