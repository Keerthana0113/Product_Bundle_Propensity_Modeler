/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#C7652B",
          primary: "#C7652B",
          deep: "#A9471D",
          warm: "#E58A45",
          50: "#FFF8F0",
          100: "#F3E6D6",
          200: "#E8D0B5",
          500: "#C7652B",
          600: "#A9471D",
          700: "#8B3915",
        },
        cocoa: {
          DEFAULT: "#4A2D22",
          dark: "#4A2D22",
          medium: "#76513B",
          caramel: "#D9AD7A",
        },
        cream: {
          DEFAULT: "#FFF8F0",
          beige: "#F3E6D6",
        },
        "app-bg": "#FFF8F0",
        ink: {
          DEFAULT: "#35251D",
          secondary: "#806D5E",
        },
        "line-border": "#EAD8C4",
        "emerald-ok": "#2E7D4F",
      },
      fontFamily: {
        sans: ["Inter", "Manrope", "system-ui", "-apple-system", "sans-serif"],
        display: ["Manrope", "Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
