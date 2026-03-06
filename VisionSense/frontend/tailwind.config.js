/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        'orient-orange': '#F26522',
        'orient-dark': '#1a1a1a',
        'orient-gray': '#333333',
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
