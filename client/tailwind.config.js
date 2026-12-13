/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#101B36",
          primary: "#101B36",
          deep: "#0A1226",
          secondary: "#19294A",
          50: "#F0F4FA",
          100: "#DAE3F2",
          600: "#243B6B",
          700: "#19294A",
          800: "#101B36",
          900: "#0A1226",
        },
        brand: {
          50: "#F2F0FD",
          100: "#E4E0FB",
          500: "#7665E8",
          600: "#6351DF",
          700: "#4F3CC9",
          violet: "#7665E8",
          blue: "#4B83F5",
        },
        electric: "#4B83F5",
        saffron: "#F2A93B",
        "app-bg": "#F5F7FC",
        ink: {
          DEFAULT: "#18233B",
          secondary: "#758198",
        },
        "line-border": "#E5EAF3",
        "emerald-ok": "#16A36A",
      },
      fontFamily: {
        sans: ["Inter", "Manrope", "system-ui", "-apple-system", "sans-serif"],
        display: ["Manrope", "Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
