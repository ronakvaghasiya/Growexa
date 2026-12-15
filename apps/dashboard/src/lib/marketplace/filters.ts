import type {
  CreatorMetric,
  DiscoveryFilters,
  DiscoverySort,
  PublicCreatorProfile,
} from "./types";

const MAX_PAGE_SIZE = 50;
const DEFAULT_PAGE_SIZE = 20;
const ALLOWED_SORT = new Set<DiscoverySort>([
  "id",
  "updated_desc",
  "name_asc",
  "published_desc",
]);

export type ParsedDiscoveryFilters = {
  categoryId: string | null;
  region: string | null;
  language: string | null;
  platform: string | null;
  verifiedMetricKey: string | null;
  verifiedMetricMin: number | null;
  verifiedMetricMax: number | null;
  page: number;
  pageSize: number;
  q: string | null;
  sort: DiscoverySort;
};

export type FilterParseResult =
  | { ok: true; filters: ParsedDiscoveryFilters }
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

function asOptionalNonNegInt(value: unknown): number | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return undefined;
  return n;
}

function asOptionalSlug(value: unknown, max = 64): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > max) return undefined;
  return trimmed;
}

/**
 * Server-side discovery filter validation.
 * Missing verified metrics stay distinct from zero.
 */
export function parseDiscoveryFilters(input: DiscoveryFilters): FilterParseResult {
  const categoryId = asOptionalSlug(input.categoryId, 64);
  if (categoryId === undefined) return { ok: false, error: "invalid_category" };

  const region = asOptionalSlug(input.region, 120);
  if (region === undefined) return { ok: false, error: "invalid_region" };

  const language = asOptionalSlug(input.language, 16);
  if (language === undefined) return { ok: false, error: "invalid_language" };

  const platform = asOptionalSlug(input.platform, 40);
  if (platform === undefined) return { ok: false, error: "invalid_platform" };

  const verifiedMetricKey = asOptionalSlug(input.verifiedMetricKey, 64);
  if (verifiedMetricKey === undefined) return { ok: false, error: "invalid_metric_key" };

  const verifiedMetricMin = asOptionalNonNegInt(input.verifiedMetricMin);
  if (verifiedMetricMin === undefined) return { ok: false, error: "invalid_metric_min" };

  const verifiedMetricMax = asOptionalNonNegInt(input.verifiedMetricMax);
  if (verifiedMetricMax === undefined) return { ok: false, error: "invalid_metric_max" };

  if (
    verifiedMetricMin !== null &&
    verifiedMetricMax !== null &&
    verifiedMetricMin > verifiedMetricMax
  ) {
    return { ok: false, error: "invalid_metric_range" };
  }

  if (
    (verifiedMetricMin !== null || verifiedMetricMax !== null) &&
    verifiedMetricKey === null
  ) {
    return { ok: false, error: "metric_key_required_for_range" };
  }

  const page = asPositiveInt(input.page, 1);
  let pageSize = asPositiveInt(input.pageSize, DEFAULT_PAGE_SIZE);
  if (pageSize > MAX_PAGE_SIZE) pageSize = MAX_PAGE_SIZE;

  const qRaw = input.q;
  let q: string | null = null;
  if (qRaw !== undefined && qRaw !== null && qRaw !== "") {
    if (typeof qRaw !== "string" || qRaw.trim().length > 120) {
      return { ok: false, error: "invalid_query" };
    }
    q = qRaw.trim().toLowerCase();
  }

  let sort: DiscoverySort = "id";
  if (input.sort !== undefined && input.sort !== null) {
    if (typeof input.sort !== "string" || !ALLOWED_SORT.has(input.sort as DiscoverySort)) {
      return { ok: false, error: "invalid_sort" };
    }
    sort = input.sort as DiscoverySort;
  }

  return {
    ok: true,
    filters: {
      categoryId,
      region,
      language,
      platform,
      verifiedMetricKey,
      verifiedMetricMin,
      verifiedMetricMax,
      page,
      pageSize,
      q,
      sort,
    },
  };
}

/** Stable pagination offset from validated page/pageSize. */
export function discoveryOffset(filters: ParsedDiscoveryFilters): number {
  return (filters.page - 1) * filters.pageSize;
}

/**
 * In-memory filter for unit tests / empty-store scaffolding.
 * Profiles must already be directory-eligible; metrics map is optional.
 */
export function filterDirectoryProfiles(input: {
  profiles: PublicCreatorProfile[];
  metricsByProfileId?: Record<string, CreatorMetric[]>;
  filters: ParsedDiscoveryFilters;
}): { items: PublicCreatorProfile[]; total: number } {
  const { filters, metricsByProfileId = {} } = input;
  let rows = input.profiles.filter(
    (p) =>
      p.directoryOptIn &&
      p.status === "published" &&
      (p.visibility === "directory" || p.visibility === "public"),
  );

  if (filters.categoryId) {
    rows = rows.filter((p) => p.categoryId === filters.categoryId);
  }
  if (filters.region) {
    rows = rows.filter((p) => (p.region ?? "").toLowerCase() === filters.region!.toLowerCase());
  }
  if (filters.language) {
    rows = rows.filter((p) =>
      p.languageCodes.map((c) => c.toLowerCase()).includes(filters.language!.toLowerCase()),
    );
  }
  if (filters.platform) {
    rows = rows.filter((p) =>
      p.platforms.map((c) => c.toLowerCase()).includes(filters.platform!.toLowerCase()),
    );
  }
  if (filters.q) {
    rows = rows.filter((p) => {
      const hay = `${p.displayName} ${p.headline ?? ""} ${p.niche ?? ""}`.toLowerCase();
      return hay.includes(filters.q!);
    });
  }

  if (filters.verifiedMetricKey) {
    rows = rows.filter((p) => {
      const metrics = metricsByProfileId[p.id] ?? [];
      const metric = metrics.find(
        (m) =>
          m.metricKey === filters.verifiedMetricKey &&
          (m.source === "verified_provider" || m.source === "admin") &&
          m.metricValue !== null,
      );
      // Missing metrics excluded from range filters (null ≠ zero)
      if (!metric || metric.metricValue === null) return false;
      if (filters.verifiedMetricMin !== null && metric.metricValue < filters.verifiedMetricMin) {
        return false;
      }
      if (filters.verifiedMetricMax !== null && metric.metricValue > filters.verifiedMetricMax) {
        return false;
      }
      return true;
    });
  }

  rows = [...rows].sort((a, b) => {
    switch (filters.sort) {
      case "name_asc":
        return a.displayName.localeCompare(b.displayName) || a.id.localeCompare(b.id);
      case "updated_desc":
      case "published_desc":
        // In-memory store lacks timestamps — fall back to stable id desc
        return b.id.localeCompare(a.id);
      case "id":
      default:
        return a.id.localeCompare(b.id);
    }
  });
  const total = rows.length;
  const start = discoveryOffset(filters);
  const items = rows.slice(start, start + filters.pageSize);
  return { items, total };
}
