import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#F7F3EC",
        linen: "#EFE8DC",
        sand: "#D9CDB8",
        taupe: "#6F6053",
        espresso: "#2B231D",
        gold: "#B08D57",
        sage: "#8A9A86",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: { luxe: "0.28em" },
    },
  },
  plugins: [],
} satisfies Config;
