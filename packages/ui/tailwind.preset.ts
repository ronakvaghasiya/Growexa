import type { Config } from "tailwindcss";

/**
 * Shared Growexa theme — Volt Lattice tokens (docs/DESIGN_SYSTEM.md).
 * Semantic names stable; hex provisional pending founder brand lock.
 * Harbor Forge remains the documented kill-switch alternate.
 */
const preset: Config = {
  content: [],
  darkMode: ["class"],
  theme: {
    extend: {
      colors: {
        bg: "var(--color-bg)",
        "bg-elevated": "var(--color-bg-elevated)",
        "bg-muted": "var(--color-bg-muted)",
        ink: "var(--color-ink)",
        "ink-muted": "var(--color-ink-muted)",
        border: "var(--color-border)",
        brand: {
          DEFAULT: "var(--color-brand)",
          hover: "var(--color-brand-hover)",
        },
        accent: "var(--color-accent)",
        signal: "var(--color-signal)",
        success: "var(--color-success)",
        warning: "var(--color-warning)",
        danger: "var(--color-danger)",
        info: "var(--color-info)",
        focus: "var(--color-focus)",
      },
      fontFamily: {
        display: ["var(--font-display)", "Segoe UI", "sans-serif"],
        sans: ["var(--font-sans)", "Segoe UI", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
      },
      boxShadow: {
        focus: "0 0 0 3px color-mix(in srgb, var(--color-focus) 35%, transparent)",
      },
    },
  },
  plugins: [],
};

export default preset;
