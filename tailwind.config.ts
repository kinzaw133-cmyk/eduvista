import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0B1F44",
        midnight: "#0F2957",
        brand: "#2563EB",
        gold: "#F59E0B",
        surface: "#F5F7FB",
        ink: "#1F2937",
      },
      boxShadow: {
        bento: "0 8px 30px rgba(11, 31, 68, 0.05)",
        glow: "0 12px 32px rgba(37, 99, 235, 0.25)",
      },
    },
  },
  plugins: [],
} satisfies Config;
