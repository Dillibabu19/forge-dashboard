/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // Values live in src/index.css, one set per theme.
      colors: {
        canvas: "var(--canvas)",
        panel: "var(--panel)",
        raised: "var(--raised)",
        hover: "var(--hover)",
        line: "var(--line)",
        "line-strong": "var(--line-strong)",
        control: "var(--control)",
        ink: "var(--ink)",
        "ink-2": "var(--ink-2)",
        "ink-3": "var(--ink-3)",
        solid: "var(--solid)",
        "solid-hover": "var(--solid-hover)",
        "on-solid": "var(--on-solid)",
        accent: "var(--accent)",
        link: "var(--link)",
        good: "var(--good)",
        warn: "var(--warn)",
        bad: "var(--bad)",
        "bad-text": "var(--bad-text)",
        "bad-solid": "var(--bad-solid)",
      },
      fontFamily: {
        sans: ['"Geist Variable"', "system-ui", "sans-serif"],
        mono: ['"Geist Mono Variable"', "ui-monospace", "monospace"],
      },
      fontSize: {
        ui: ["13px", "20px"],
        title: ["20px", { lineHeight: "28px", letterSpacing: "-0.015em" }],
        figure: ["44px", { lineHeight: "48px", letterSpacing: "-0.035em" }],
      },
      boxShadow: {
        overlay: "var(--shadow-overlay)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" } },
        "pop-in": { from: { opacity: "0", transform: "translateY(4px) scale(0.985)" } },
        "slide-in": { from: { transform: "translateX(-100%)" } },
      },
      animation: {
        "fade-in": "fade-in 120ms ease-out",
        "pop-in": "pop-in 140ms cubic-bezier(0.2, 0.8, 0.3, 1)",
        "slide-in": "slide-in 180ms cubic-bezier(0.2, 0.8, 0.3, 1)",
      },
    },
  },
  plugins: [],
};
