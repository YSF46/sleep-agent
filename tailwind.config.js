/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Bordeaux / mocha foundation
        wine: {
          950: "#15090C", // deep wine-black, page bg
          900: "#1F1014", // surface
          850: "#2A171C", // raised card
          800: "#341B23", // elevated / popover
          700: "#4A2832",
          600: "#6B3947",
        },
        // Champagne / candlelight accent
        champagne: {
          DEFAULT: "#C9A876",
          soft: "#E2C699",
          deep: "#A88556",
        },
        cream: {
          DEFAULT: "#F5EBE0",
          muted: "#C9B8A8",
          dim: "#8A7868",
        },
      },
      fontFamily: {
        // sans loaded via next/font in layout.tsx
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "ui-serif", "Georgia", "serif"],
        mono: ["ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(201,168,118,0.12), 0 20px 60px -20px rgba(0,0,0,0.6)",
        "glow-strong": "0 0 0 1px rgba(201,168,118,0.25), 0 30px 80px -20px rgba(0,0,0,0.7)",
      },
      backgroundImage: {
        "candle": "radial-gradient(60% 40% at 50% 0%, rgba(201,168,118,0.08), transparent 70%), radial-gradient(80% 50% at 100% 100%, rgba(74,40,50,0.4), transparent 60%)",
      },
    },
  },
  plugins: [],
};
