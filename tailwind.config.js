/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sanctuary: {
          teal: '#006D6D',
          'teal-dark': '#005F56',
          green: '#4CAF93',
          mint: '#7BC67E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        baby: ['"Baloo 2"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
