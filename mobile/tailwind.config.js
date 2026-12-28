/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      fontFamily: {
        display: ['Outfit_700Bold'],
        'display-bold': ['Outfit_800ExtraBold'],
        sans: ['PlusJakartaSans_400Regular'],
        'sans-medium': ['PlusJakartaSans_500Medium'],
        'sans-semibold': ['PlusJakartaSans_600SemiBold'],
        'sans-bold': ['PlusJakartaSans_700Bold'],
      },
      colors: {
        brand: {
          deep: '#1d4ed8',
          blue: '#2563eb',
          azure: '#3b82f6',
          indigo: '#6366f1',
          violet: '#8b5cf6',
          purple: '#a855f7',
          ice: '#eef2ff',
        },
      },
      borderRadius: {
        btn: '12px',
      },
    },
  },
  plugins: [],
}
