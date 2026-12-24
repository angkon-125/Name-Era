import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#FAF8F3",
        emerald: "#0B3D35",
        charcoal: "#202824",
        sage: "#DCE9E2",
        gold: "#C6A15B",
        night: "#082A25",
      },
      fontFamily: {
        sans: ["Inter", "Hind Siliguri", "Noto Sans Bengali", "Segoe UI", "sans-serif"],
        serif: ["Cormorant Garamond", "Noto Serif Bengali", "Georgia", "serif"],
        bn: ["Hind Siliguri", "Noto Sans Bengali", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 50px rgba(11, 61, 53, 0.09)",
        card: "0 8px 30px rgba(32, 40, 36, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
