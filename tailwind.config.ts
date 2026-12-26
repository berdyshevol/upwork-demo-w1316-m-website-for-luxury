import type { Config } from "tailwindcss";

// A jeweller's bench in north light: cool, exact, quiet. Gold belongs to the metal and the
// inlaid scale in the pictures, so there is no gold here on purpose.
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        page: "#E3E5E3",
        raised: "#F3F4F2",
        ink: "#14211E",
        soft: "#52605C",
        lacquer: { DEFAULT: "#0C2F28", up: "#164139" },
        line: "#B9C0BC",
        edge: "#74807B",
        error: "#8C2F2A",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Baskerville", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        // Names and page titles, 44 px on a phone to 92 px on a desktop.
        title: ["clamp(2.75rem, 1.6rem + 4.7vw, 5.75rem)", { lineHeight: "1", letterSpacing: "-0.02em" }],
        name: ["1.375rem", { lineHeight: "1.2", letterSpacing: "-0.005em" }],
        read: ["1.25rem", { lineHeight: "1.35" }],
      },
      borderRadius: { DEFAULT: "2px" },
      spacing: { gutter: "clamp(1.25rem, 5vw, 4.5rem)" },
      maxWidth: { shop: "100rem" },
      transitionTimingFunction: { DEFAULT: "cubic-bezier(0.23, 1, 0.32, 1)" },
    },
  },
  plugins: [],
} satisfies Config;
