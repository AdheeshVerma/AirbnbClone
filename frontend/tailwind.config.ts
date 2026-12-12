import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Airbnb Cereal VF"',
          '"Circular"',
          '"Plus Jakarta Sans"',
          '"Inter"',
          '"Adwaita Sans"',
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        brand: {
          DEFAULT: "#FF385C",
          dark: "#E00B41",
          light: "#FFE7EB",
        },
        ink: {
          DEFAULT: "#222222",
          muted: "#717171",
          subtle: "#B0B0B0",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          soft: "#F7F7F7",
          border: "#EBEBEB",
        },
      },
    },
  },
  plugins: [],
};

export default config;
