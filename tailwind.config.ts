import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#FF385C", hover: "#E31C5F", soft: "#FFF1F3" },
        ink: { DEFAULT: "#222222", muted: "#717171", faint: "#B0B0B0" },
        line: "#DDDDDD",
        canvas: { DEFAULT: "#FFFFFF", soft: "#F7F7F7" },
      },
      fontFamily: { sans: ["'Inter Variable'", "system-ui", "sans-serif"] },
      borderRadius: { card: "12px", pill: "9999px", xl2: "20px" },
      boxShadow: {
        card: "0 6px 16px rgba(0,0,0,0.12)",
        search: "0 3px 12px rgba(0,0,0,0.10)",
        float: "0 8px 28px rgba(0,0,0,0.28)",
      },
      maxWidth: { page: "1760px" },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: { shimmer: "shimmer 1.4s infinite" },
    },
  },
  plugins: [],
} satisfies Config;
