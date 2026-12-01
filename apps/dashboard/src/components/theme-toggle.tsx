"use client";

import { Button } from "@growexa/ui";
import { useTheme } from "./theme-provider";
import type { ThemePreference } from "@/lib/theme";

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="inline-flex rounded-md border border-border bg-bg-elevated p-0.5"
      role="group"
      aria-label="Theme"
    >
      {OPTIONS.map((opt) => (
        <Button
          key={opt.value}
          type="button"
          size="sm"
          variant={theme === opt.value ? "secondary" : "ghost"}
          aria-pressed={theme === opt.value}
          onClick={() => setTheme(opt.value)}
          className="h-8 px-2 text-xs"
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
}
