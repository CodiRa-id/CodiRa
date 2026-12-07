/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{html,js}"
  ],
  theme: {
    extend: {
      fontFamily: {
        marker: ['"Permanent Marker"', 'cursive'],
        hand: ['"Patrick Hand"', 'cursive'],
        code: ['"JetBrains Mono"', 'monospace'],
        brand: ['"Outfit"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        paper: '#f1f8fe',
        'paper-2': '#ffffff',
        ink: 'hsl(0 0% 8%)',
        highlight: '#2eb5fa',
        'highlight-hover': '#18a5f2',
        'highlight-light': '#e0f4fe',
        'highlight-tint': '#f0f9ff',
      },
    },
  },
  plugins: [],
}
