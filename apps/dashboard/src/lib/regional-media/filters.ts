import { parseCategory } from "./categories";
import { isCanonicalRegionId } from "./regions";
import type { DirectoryFilters, PublicMediaPage, RegionalMediaCategory } from "./types";

const MAX_PAGE_SIZE = 50;
const DEFAULT_PAGE_SIZE = 20;

export type ParsedDirectoryFilters = {
  category: RegionalMediaCategory | null;
  regionIds: string[];
  platform: string | null;
  page: number;
  pageSize: number;
  q: string | null;
};

export type FilterParseResult =
  | { ok: true; filters: ParsedDirectoryFilters }
  | { ok: false; error: string };

function asPositiveInt(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value) && value >= 1) {
    return Math.floor(value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n) && n >= 1) return Math.floor(n);
  }
  return fallback;
}

/**
 * Server-side directory filter validation.
 * Region filters require canonical Gujarat IDs; combined category+region supported.
 */
export function parseDirectoryFilters(input: DirectoryFilters): FilterParseResult {
  const cat = parseCategory(input.category);
  if (!cat.ok) return cat;

  const regionIds: string[] = [];
  const seen = new Set<string>();
  const rawRegions = [
    ...(input.regionId ? [input.regionId] : []),
    ...(input.regionIds ?? []),
  ];
  for (const id of rawRegions) {
    if (typeof id !== "string" || !isCanonicalRegionId(id)) {
      return { ok: false, error: "invalid_region_id" };
    }
    if (seen.has(id)) continue;
    seen.add(id);
    regionIds.push(id);
  }
  if (regionIds.length > 20) return { ok: false, error: "too_many_regions" };

  let platform: string | null = null;
  if (input.platform !== undefined && input.platform !== null && input.platform !== "") {
    if (typeof input.platform !== "string" || input.platform.trim().length > 40) {
      return { ok: false, error: "invalid_platform" };
    }
    platform = input.platform.trim().toLowerCase();
  }

  const page = asPositiveInt(input.page, 1);
  let pageSize = asPositiveInt(input.pageSize, DEFAULT_PAGE_SIZE);
  if (pageSize > MAX_PAGE_SIZE) pageSize = MAX_PAGE_SIZE;

  let q: string | null = null;
  if (input.q !== undefined && input.q !== null && input.q !== "") {
    if (typeof input.q !== "string" || input.q.trim().length > 120) {
      return { ok: false, error: "invalid_query" };
    }
    q = input.q.trim().toLowerCase();
  }

  return {
    ok: true,
    filters: {
      category: cat.category,
      regionIds,
      platform,
      page,
      pageSize,
      q,
    },
  };
}

export function directoryOffset(filters: ParsedDirectoryFilters): number {
  return (filters.page - 1) * filters.pageSize;
}

/**
 * In-memory filter for unit tests / empty-store scaffolding.
 * Never invents listings — only filters provided pages.
 */
export function filterDirectoryPages(input: {
  pages: PublicMediaPage[];
  filters: ParsedDirectoryFilters;
}): { items: PublicMediaPage[]; total: number } {
  const { filters } = input;
  let rows = input.pages.filter(
    (p) =>
      p.directoryOptIn &&
      p.status === "published" &&
      p.ownershipVerified &&
      (p.visibility === "directory" || p.visibility === "public"),
  );

  if (filters.category) {
    rows = rows.filter((p) => p.category === filters.category);
  }
  if (filters.regionIds.length > 0) {
    const want = new Set(filters.regionIds);
    rows = rows.filter((p) => p.regionIds.some((r) => want.has(r)));
  }
  if (filters.platform) {
    rows = rows.filter((p) => p.platform.toLowerCase() === filters.platform);
  }
  if (filters.q) {
    rows = rows.filter((p) => {
      const hay = `${p.displayName} ${p.headline ?? ""} ${p.handle}`.toLowerCase();
      return hay.includes(filters.q!);
    });
  }

  rows = [...rows].sort((a, b) => a.id.localeCompare(b.id));
  const total = rows.length;
  const start = directoryOffset(filters);
  const items = rows.slice(start, start + filters.pageSize);
  return { items, total };
}
