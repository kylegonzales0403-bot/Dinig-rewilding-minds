/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#2B2438',
        inkSoft: '#4A3F5C',
        parchment: {
          DEFAULT: '#F4E4C1',
          light: '#FBF0DA',
          dark: '#E8D3A5',
          deep: '#D9BF8C',
        },
        wood: {
          DEFAULT: '#7A4B2A',
          light: '#9A6636',
          dark: '#4E2F1B',
        },
        forge: {
          DEFAULT: '#E8743B',
          dark: '#C95A26',
          light: '#F5986B',
        },
        ember: {
          DEFAULT: '#F2B84B',
          dark: '#D99A2B',
          light: '#F9D68A',
        },
        grass: {
          DEFAULT: '#6BAA4F',
          dark: '#4F8539',
          light: '#8CC46E',
        },
        stone: {
          DEFAULT: '#8C8F98',
          dark: '#6B6E78',
          light: '#B4B7BF',
        },
        banner: {
          DEFAULT: '#C8433A',
          dark: '#A02F28',
          light: '#E06A5F',
        },
        sky: {
          DEFAULT: '#8FD3F4',
          dark: '#5FB2DD',
        },
      },
      // ONE typeface everywhere: Inter. `font-display` is kept as an alias so every
      // existing heading class still works, but it now renders Inter too.
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Text', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderColor: {
        DEFAULT: 'rgba(255,255,255,0.55)',
      },
      boxShadow: {
        card: '0 3px 0 0 #2B2438, 0 6px 14px rgba(43,36,56,0.18)',
        soft: '0 1px 0 rgba(255,255,255,0.7) inset, 0 20px 40px -22px rgba(60,0,20,0.45)',
        lift: '0 2px 4px rgba(16,24,40,0.04), 0 18px 36px -16px rgba(94,0,32,0.22)',
        btn: '0 3px 0 0 #2B2438',
        'btn-sm': '0 2px 0 0 #2B2438',
      },
      borderRadius: {
        card: '14px',
      },
      keyframes: {
        floatY: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
      animation: {
        floatY: 'floatY 3s ease-in-out infinite',
        flicker: 'flicker 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
