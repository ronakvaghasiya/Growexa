/**
 * Parse authorized regional-media CSV for import preview/commit.
 * Expected headers: platform,handle,display_name,page_url,region_id,category
 */
import type { ImportRowInput } from "./import";

const REQUIRED = ["platform", "handle"] as const;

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
  for (const req of REQUIRED) {
    if (!headers.includes(req)) return { ok: false, error: `missing_column_${req}` };
  }

  const idx = (name: string) => headers.indexOf(name);
  const rows: ImportRowInput[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]!);
    const get = (name: string) => {
      const j = idx(name);
      if (j < 0) return "";
      return (cells[j] ?? "").trim();
    };
    rows.push({
      platform: get("platform"),
      handle: get("handle"),
      displayName: get("display_name") || get("displayname") || null,
      pageUrl: get("page_url") || get("pageurl") || null,
      regionId: get("region_id") || get("regionid") || null,
      category: get("category") || null,
    });
  }

  return { ok: true, rows };
}
