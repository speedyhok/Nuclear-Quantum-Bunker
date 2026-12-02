/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        norad: {
          bg: '#070B14',
          surface: '#0D1424',
          border: '#1E293B',
        },
        classical: {
          DEFAULT: '#F59E0B',
          soft: 'rgba(245, 158, 11, 0.14)',
        },
        quantum: {
          cyan: '#06B6D4',
          violet: '#8B5CF6',
          soft: 'rgba(6, 182, 212, 0.14)',
        },
        outcome: {
          win: '#10B981',
          lose: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
}
