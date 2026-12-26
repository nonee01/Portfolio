import type { Config } from "tailwindcss"

const config: Config = {
  darkMode: ["class"],
  content: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}", "lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: {
          DEFAULT: "var(--foreground)",
          secondary: "var(--foreground-secondary)",
          tertiary: "var(--foreground-tertiary)",
        },
        border: "var(--border)",
        tn: { blue: "var(--accent)", green: "var(--foreground)" },
      },
      fontFamily: {
        sans: ["var(--font-heros)", "Helvetica", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
}

export default config
