import { isRegionalMediaCategory } from "./categories";
import { normalizeHandle } from "./registration";
import { isCanonicalRegionId } from "./regions";
import type { RegionalMediaCategory } from "./types";

export type ImportRowInput = {
  platform: string;
  handle: string;
  displayName?: string | null;
  pageUrl?: string | null;
  regionId?: string | null;
  category?: string | null;
};

export type ImportPreviewRow = {
  platform: string;
  handle: string;
  displayName: string | null;
  pageUrl: string | null;
  regionId: string | null;
  category: RegionalMediaCategory | null;
  rowError: string | null;
  duplicate: boolean;
};

export type ImportBatchDraft = {
  sourceName: string;
  sourceDate: string;
  permissionNote: string;
  rows: ImportRowInput[];
};

const HANDLE_RE = /^[a-z0-9._-]{2,64}$/;
const HTTPS_RE = /^https:\/\/[^\s]{3,500}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Authorized Gujarat directory import — preview with errors; dedupe handles.
 * No scraping; requires source name, date, and permission note.
 */
export function previewImportBatch(input: {
  draft: ImportBatchDraft;
  existingHandles: Array<{ platform: string; handle: string }>;
}):
  | { ok: true; rows: ImportPreviewRow[]; errorCount: number; duplicateCount: number }
  | { ok: false; error: string } {
  const { draft } = input;

  if (typeof draft.sourceName !== "string" || draft.sourceName.trim().length < 1) {
    return { ok: false, error: "missing_source_name" };
  }
  if (draft.sourceName.trim().length > 200) return { ok: false, error: "invalid_source_name" };

  if (typeof draft.sourceDate !== "string" || !DATE_RE.test(draft.sourceDate)) {
    return { ok: false, error: "invalid_source_date" };
  }

  if (typeof draft.permissionNote !== "string" || draft.permissionNote.trim().length < 1) {
    return { ok: false, error: "missing_permission_note" };
  }
  if (draft.permissionNote.trim().length > 2000) {
    return { ok: false, error: "invalid_permission_note" };
  }

  if (!Array.isArray(draft.rows) || draft.rows.length === 0) {
    return { ok: false, error: "empty_import" };
  }
  if (draft.rows.length > 5000) return { ok: false, error: "import_too_large" };

  const existing = new Set(
    input.existingHandles.map(
      (h) => `${h.platform.toLowerCase()}::${normalizeHandle(h.handle)}`,
    ),
  );
  const inBatch = new Set<string>();

  const rows: ImportPreviewRow[] = [];
  let errorCount = 0;
  let duplicateCount = 0;

  for (const raw of draft.rows) {
    let rowError: string | null = null;
    let platform = "";
    let handle = "";
    let displayName: string | null = null;
    let pageUrl: string | null = null;
    let regionId: string | null = null;
    let category: RegionalMediaCategory | null = null;
    let duplicate = false;

    if (typeof raw.platform !== "string" || raw.platform.trim().length < 1) {
      rowError = "invalid_platform";
    } else {
      platform = raw.platform.trim().toLowerCase();
      if (platform.length > 40) rowError = "invalid_platform";
    }

    if (!rowError) {
      if (typeof raw.handle !== "string") {
        rowError = "invalid_handle";
      } else {
        handle = normalizeHandle(raw.handle);
        if (!HANDLE_RE.test(handle)) rowError = "invalid_handle";
      }
    }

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
      raw.displayName !== undefined &&
      raw.displayName !== null &&
      raw.displayName !== ""
    ) {
      if (typeof raw.displayName !== "string" || raw.displayName.trim().length > 160) {
        rowError = "invalid_display_name";
      } else {
        displayName = raw.displayName.trim();
      }
    }

    if (
      !rowError &&
      raw.pageUrl !== undefined &&
      raw.pageUrl !== null &&
      raw.pageUrl !== ""
    ) {
      if (typeof raw.pageUrl !== "string" || !HTTPS_RE.test(raw.pageUrl.trim())) {
        rowError = "invalid_page_url";
      } else {
        pageUrl = raw.pageUrl.trim();
      }
    }

    if (
      !rowError &&
      raw.regionId !== undefined &&
      raw.regionId !== null &&
      raw.regionId !== ""
    ) {
      if (typeof raw.regionId !== "string" || !isCanonicalRegionId(raw.regionId)) {
        rowError = "invalid_region_id";
      } else {
        regionId = raw.regionId;
      }
    }

    if (
      !rowError &&
      raw.category !== undefined &&
      raw.category !== null &&
      raw.category !== ""
    ) {
      if (!isRegionalMediaCategory(raw.category)) {
        rowError = "invalid_category";
      } else {
        category = raw.category;
      }
    }

    if (rowError) errorCount += 1;

    rows.push({
      platform,
      handle,
      displayName,
      pageUrl,
      regionId,
      category,
      rowError,
      duplicate,
    });
  }

  return { ok: true, rows, errorCount, duplicateCount };
}
