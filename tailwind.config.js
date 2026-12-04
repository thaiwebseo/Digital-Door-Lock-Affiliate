/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-ibm-thai)', 'var(--font-ibm-sans)', 'sans-serif'],
        mono: ['var(--font-ibm-thai)', 'var(--font-ibm-sans)', 'sans-serif'],
        label: ['var(--font-ibm-thai)', 'var(--font-ibm-sans)', 'sans-serif'],
      },
      colors: {
        alabaster: '#FAF9F6',
        sand: '#F4F1EA',
        ink: '#18181B',
        'slate-muted': '#52525B',
        hairline: '#E4E4E7',
        'hairline-warm': '#E5E5E0',
        shopee: '#EE4D2D',
        'shopee-hover': '#D73E20',
      },
    },
  },
  plugins: [],
};
