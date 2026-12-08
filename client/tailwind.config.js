/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#1B2E23', deep: '#12201A', mid: '#2C4433', light: '#4A6B52' },
        ivory: { DEFAULT: '#F7F3EC', warm: '#EFE7D9' },
        sand: { DEFAULT: '#D9C7A8', deep: '#C4AF8C' },
        gold: { DEFAULT: '#B08D4F', light: '#C9A76A' },
        charcoal: '#22201C',
        bark: '#5C4A36',
      },
      fontFamily: {
        serif: ['Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { luxe: '0.22em' },
    },
  },
  plugins: [],
};
