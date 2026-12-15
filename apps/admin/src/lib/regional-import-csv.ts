/** Admin-local CSV parser for regional media import (mirrors dashboard helper). */

export type ImportRowInput = {
  platform: string;
  handle: string;
  displayName?: string | null;
  pageUrl?: string | null;
  regionId?: string | null;
  category?: string | null;
};

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      cells.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

export function parseRegionalMediaCsv(csvText: string):
  | { ok: true; rows: ImportRowInput[] }
  | { ok: false; error: string } {
  const text = csvText.replace(/^\uFEFF/, "").trim();
  if (!text) return { ok: false, error: "empty_csv" };
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { ok: false, error: "csv_needs_header_and_row" };
  if (lines.length > 5001) return { ok: false, error: "import_too_large" };

  const headers = splitCsvLine(lines[0]!).map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  if (!headers.includes("platform") || !headers.includes("handle")) {
    return { ok: false, error: "missing_column_platform_or_handle" };
  }

  const idx = (name: string) => headers.indexOf(name);
  const rows: ImportRowInput[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]!);
    const get = (name: string) => {
      const j = idx(name);
      return j < 0 ? "" : (cells[j] ?? "").trim();
    };
    rows.push({
      platform: get("platform"),
      handle: get("handle"),
      displayName: get("display_name") || null,
      pageUrl: get("page_url") || null,
      regionId: get("region_id") || null,
      category: get("category") || null,
    });
  }
  return { ok: true, rows };
}

const HANDLE_RE = /^[a-z0-9._-]{2,64}$/;
const HTTPS_RE = /^https:\/\/[^\s]{3,500}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CATEGORIES = new Set(["news", "city", "meme", "event", "entertainment", "other"]);
const REGIONS = new Set([
  "in-gj",
  "in-gj-ahmedabad",
  "in-gj-surat",
  "in-gj-vadodara",
  "in-gj-rajkot",
  "in-gj-bhavnagar",
  "in-gj-jamnagar",
  "in-gj-gandhinagar",
  "in-gj-junagadh",
]);

function normalizeHandle(handle: string): string {
  return handle.trim().toLowerCase().replace(/^@/, "");
}

export function previewImportRows(input: {
  sourceName: string;
  sourceDate: string;
  permissionNote: string;
  rows: ImportRowInput[];
  existingHandles: Array<{ platform: string; handle: string }>;
}):
  | {
      ok: true;
      rows: Array<ImportRowInput & { rowError: string | null; duplicate: boolean; handle: string }>;
      errorCount: number;
      duplicateCount: number;
    }
  | { ok: false; error: string } {
  if (!input.sourceName.trim()) return { ok: false, error: "missing_source_name" };
  if (!DATE_RE.test(input.sourceDate)) return { ok: false, error: "invalid_source_date" };
  if (!input.permissionNote.trim()) return { ok: false, error: "missing_permission_note" };
  if (!input.rows.length) return { ok: false, error: "empty_import" };

  const existing = new Set(
    input.existingHandles.map((h) => `${h.platform.toLowerCase()}::${normalizeHandle(h.handle)}`),
  );
  const inBatch = new Set<string>();
  let errorCount = 0;
  let duplicateCount = 0;
  const rows = input.rows.map((raw) => {
    let rowError: string | null = null;
    const platform = (raw.platform ?? "").trim().toLowerCase();
    let handle = "";
    if (!platform || platform.length > 40) rowError = "invalid_platform";
    if (!rowError) {
      handle = normalizeHandle(raw.handle ?? "");
      if (!HANDLE_RE.test(handle)) rowError = "invalid_handle";
    }
    let duplicate = false;
    if (!rowError) {
      const key = `${platform}::${handle}`;
      if (existing.has(key) || inBatch.has(key)) {
        duplicate = true;
        duplicateCount += 1;
      }
      inBatch.add(key);
    }
    if (
      !rowError &&
      raw.pageUrl &&
      typeof raw.pageUrl === "string" &&
      raw.pageUrl.trim() &&
      !HTTPS_RE.test(raw.pageUrl.trim())
    ) {
      rowError = "invalid_page_url";
    }
    if (!rowError && raw.regionId && !REGIONS.has(raw.regionId)) rowError = "invalid_region_id";
    if (!rowError && raw.category && !CATEGORIES.has(raw.category)) rowError = "invalid_category";
    if (rowError) errorCount += 1;
    return {
      ...raw,
      platform,
      handle,
      rowError,
      duplicate,
    };
  });

  return { ok: true, rows, errorCount, duplicateCount };
}
