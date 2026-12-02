import type { RegionalMediaCategory } from "./types";

export const REGIONAL_MEDIA_CATEGORIES: readonly RegionalMediaCategory[] = [
  "news",
  "city",
  "meme",
  "event",
  "entertainment",
  "other",
] as const;

const CATEGORY_SET = new Set<string>(REGIONAL_MEDIA_CATEGORIES);

export function isRegionalMediaCategory(value: unknown): value is RegionalMediaCategory {
  return typeof value === "string" && CATEGORY_SET.has(value);
}

export function parseCategory(
  value: unknown,
): { ok: true; category: RegionalMediaCategory | null } | { ok: false; error: string } {
  if (value === undefined || value === null || value === "") {
    return { ok: true, category: null };
  }
  if (!isRegionalMediaCategory(value)) return { ok: false, error: "invalid_category" };
  return { ok: true, category: value };
}
