export const THEME_COOKIE = "gx_theme";
export type ThemePreference = "light" | "dark" | "system";

export function parseThemePreference(value: string | undefined | null): ThemePreference {
  if (value === "light" || value === "dark" || value === "system") return value;
  return "system";
}
