const corporateNavy = {
  50: '#f0f4f8',
  100: '#dce5f0',
  200: '#bacae0',
  300: '#8ea8cc',
  400: '#5d81b2',
  500: '#355c91',
  600: '#1e3a5f',
  700: '#172e4d',
  800: '#12243c',
  900: '#0d1b2e',
  950: '#08111e'
}

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif']
      },
      colors: {
        brand: corporateNavy,
        indigo: corporateNavy
      }
    },
  },
  plugins: [],
}