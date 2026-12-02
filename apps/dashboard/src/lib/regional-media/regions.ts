/**
 * Gujarat city/region taxonomy — canonical IDs matching migration seed.
 * Server-side directory filtering must use these IDs only.
 */

export type RegionNode = {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
};

/** Canonical Gujarat regions (matches supabase seed; no invented media pages). */
export const GUJARAT_REGIONS: readonly RegionNode[] = [
  { id: "in-gj", name: "Gujarat", parentId: null, sortOrder: 0 },
  { id: "in-gj-ahmedabad", name: "Ahmedabad", parentId: "in-gj", sortOrder: 10 },
  { id: "in-gj-surat", name: "Surat", parentId: "in-gj", sortOrder: 20 },
  { id: "in-gj-vadodara", name: "Vadodara", parentId: "in-gj", sortOrder: 30 },
  { id: "in-gj-rajkot", name: "Rajkot", parentId: "in-gj", sortOrder: 40 },
  { id: "in-gj-bhavnagar", name: "Bhavnagar", parentId: "in-gj", sortOrder: 50 },
  { id: "in-gj-jamnagar", name: "Jamnagar", parentId: "in-gj", sortOrder: 60 },
  { id: "in-gj-gandhinagar", name: "Gandhinagar", parentId: "in-gj", sortOrder: 70 },
  { id: "in-gj-junagadh", name: "Junagadh", parentId: "in-gj", sortOrder: 80 },
  { id: "in-gj-anand", name: "Anand", parentId: "in-gj", sortOrder: 90 },
  { id: "in-gj-mehsana", name: "Mehsana", parentId: "in-gj", sortOrder: 100 },
  { id: "in-gj-morbi", name: "Morbi", parentId: "in-gj", sortOrder: 110 },
  { id: "in-gj-nadiad", name: "Nadiad", parentId: "in-gj", sortOrder: 120 },
  { id: "in-gj-bharuch", name: "Bharuch", parentId: "in-gj", sortOrder: 130 },
  { id: "in-gj-navsari", name: "Navsari", parentId: "in-gj", sortOrder: 140 },
  { id: "in-gj-surendranagar", name: "Surendranagar", parentId: "in-gj", sortOrder: 150 },
  { id: "in-gj-valsad", name: "Valsad", parentId: "in-gj", sortOrder: 160 },
  { id: "in-gj-vapi", name: "Vapi", parentId: "in-gj", sortOrder: 170 },
  { id: "in-gj-porbandar", name: "Porbandar", parentId: "in-gj", sortOrder: 180 },
  { id: "in-gj-godhra", name: "Godhra", parentId: "in-gj", sortOrder: 190 },
  { id: "in-gj-patan", name: "Patan", parentId: "in-gj", sortOrder: 200 },
  { id: "in-gj-palanpur", name: "Palanpur", parentId: "in-gj", sortOrder: 210 },
  { id: "in-gj-other", name: "Other Gujarat", parentId: "in-gj", sortOrder: 900 },
] as const;

const REGION_IDS = new Set(GUJARAT_REGIONS.map((r) => r.id));

export function isCanonicalRegionId(id: string): boolean {
  return REGION_IDS.has(id);
}

export function getRegionById(id: string): RegionNode | null {
  return GUJARAT_REGIONS.find((r) => r.id === id) ?? null;
}

export function listCityRegions(): RegionNode[] {
  return GUJARAT_REGIONS.filter((r) => r.parentId === "in-gj").slice().sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Validate one or more region IDs; rejects unknown / invented IDs. */
export function validateRegionIds(
  ids: string[] | null | undefined,
): { ok: true; regionIds: string[] } | { ok: false; error: string } {
  if (!ids || ids.length === 0) return { ok: true, regionIds: [] };
  if (!Array.isArray(ids) || ids.length > 20) return { ok: false, error: "invalid_regions" };
  const out: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (typeof id !== "string" || !isCanonicalRegionId(id)) {
      return { ok: false, error: "invalid_region_id" };
    }
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return { ok: true, regionIds: out };
}
