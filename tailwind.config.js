/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{svelte,js,ts}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        logo: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['Georgia', '"Times New Roman"', 'serif'],
      },
      colors: {
        ink: '#1a1a1a',
        paper: '#ffffff',
        night: '#121212',
      },
    },
  },
  plugins: [],
}
