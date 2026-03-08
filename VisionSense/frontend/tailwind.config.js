/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        'orient-yellow': '#FFCC00',
        'orient-green': '#288840',
        'orient-mustard': '#FED94B',
        'orient-dark': '#0a0a0a',
      },
      animation: {
        'rolling-bg': 'roll 60s linear infinite',
      },
      keyframes: {
        roll: {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-50%)' },
        }
      }
    },
  },
  plugins: [],
}
