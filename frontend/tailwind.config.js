/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        dark: '#0B0B0B',
        'dark-light': '#121212',
        gold: '#D4AF37',
        'gold-dark': '#C5A059',
        'gold-light': '#E8C84A',
      },
    },
  },
  plugins: [],
}
