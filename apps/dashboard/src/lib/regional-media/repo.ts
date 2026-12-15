/**
 * Regional media Supabase repository — directory reads + registration + import commit.
 */
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { parseDirectoryFilters, filterDirectoryPages } from "./filters";
import { previewImportBatch, type ImportBatchDraft, type ImportPreviewRow } from "./import";
import { getRegionalMediaGates } from "./service";
import type { DirectoryFilters, DirectoryPage, PublicMediaPage } from "./types";

type PageRow = {
  id: string;
  organization_id: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  platform: string;
  handle: string;
  page_url: string | null;
  category: PublicMediaPage["category"];
  visibility: PublicMediaPage["visibility"];
  status: PublicMediaPage["status"];
  directory_opt_in: boolean;
  ownership_verified: boolean;
  regional_media_page_regions?: Array<{ region_id: string }> | null;
};

function toPublic(row: PageRow): PublicMediaPage {
  return {
    id: row.id,
    organizationId: row.organization_id,
    displayName: row.display_name,
    headline: row.headline,
    bio: row.bio,
    platform: row.platform,
    handle: row.handle,
    pageUrl: row.page_url,
    category: row.category,
    regionIds: (row.regional_media_page_regions ?? []).map((r) => r.region_id),
    visibility: row.visibility,
    status: row.status,
    directoryOptIn: row.directory_opt_in,
    ownershipVerified: row.ownership_verified,
  };
}

export async function fetchDirectoryPages(
  filters: DirectoryFilters,
): Promise<DirectoryPage | { error: string }> {
  const gates = getRegionalMediaGates();
  const parsed = parseDirectoryFilters(filters);
  if (!parsed.ok) return { error: parsed.error };

  if (!gates.directoryReadAllowed) {
    return {
      items: [],
      page: parsed.filters.page,
      pageSize: parsed.filters.pageSize,
      total: 0,
      emptyReason: "gated",
    };
  }

  if (!dashboardSupabaseReady()) {
    return {
      items: [],
      page: parsed.filters.page,
      pageSize: parsed.filters.pageSize,
      total: 0,
      emptyReason: "none",
    };
  }

  const supabase = await createDashboardSupabase();
  const f = parsed.filters;

  let query = supabase
    .from("regional_media_pages")
    .select(
      "id, organization_id, display_name, headline, bio, platform, handle, page_url, category, visibility, status, directory_opt_in, ownership_verified, regional_media_page_regions(region_id)",
    )
    .eq("directory_opt_in", true)
    .eq("status", "published")
    .in("visibility", ["directory", "public"]);

  if (f.category) query = query.eq("category", f.category);
  if (f.platform) query = query.eq("platform", f.platform);
  if (f.q) {
    query = query.or(`display_name.ilike.%${f.q}%,handle.ilike.%${f.q}%`);
  }

  const { data, error } = await query.order("id", { ascending: true }).limit(500);
  if (error) {
    return {
      items: [],
      page: f.page,
      pageSize: f.pageSize,
      total: 0,
      emptyReason: "none",
    };
  }

  let pages = ((data ?? []) as PageRow[]).map(toPublic);
  if (f.regionIds.length > 0) {
    const want = new Set(f.regionIds);
    pages = pages.filter((p) => p.regionIds.some((r) => want.has(r)));
  }

  const { items, total } = filterDirectoryPages({ pages, filters: f });
  return {
    items,
    page: f.page,
    pageSize: f.pageSize,
    total,
    emptyReason: total === 0 ? "none" : null,
  };
}

export async function fetchExistingHandles(): Promise<
  Array<{ platform: string; handle: string }>
> {
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("regional_media_pages")
    .select("platform, handle")
    .limit(10000);
  if (error) return [];
  return (data ?? []) as Array<{ platform: string; handle: string }>;
}

export async function commitImportBatch(input: {
  organizationId: string;
  createdBy: string;
  draft: ImportBatchDraft;
  /** When true, rows are labeled local-dev fixtures (not production Gujarat source) */
  fixtureMode?: boolean;
}): Promise<
  | {
      ok: true;
      batchId: string;
      preview: ImportPreviewRow[];
      errorCount: number;
      duplicateCount: number;
      applied: number;
    }
  | { ok: false; error: string }
> {
  const gates = getRegionalMediaGates();
  if (!gates.importAllowed) return { ok: false, error: "regional_media_import_gated" };

  const existingHandles = await fetchExistingHandles();
  const preview = previewImportBatch({ draft: input.draft, existingHandles });
  if (!preview.ok) return { ok: false, error: preview.error };

  if (!dashboardSupabaseReady()) return { ok: false, error: "supabase_unconfigured" };
  const supabase = await createDashboardSupabase();

  const sourceName = input.fixtureMode
    ? `[local-dev-fixture] ${input.draft.sourceName.trim()}`
    : input.draft.sourceName.trim();

  const { data: batch, error: batchError } = await supabase
    .from("regional_media_import_batches")
    .insert({
      organization_id: input.organizationId,
      source_name: sourceName,
      source_date: input.draft.sourceDate,
      permission_note: input.draft.permissionNote.trim(),
      status: "applied",
      created_by: input.createdBy,
      error_summary:
        preview.errorCount > 0
          ? `${preview.errorCount} row errors; ${preview.duplicateCount} duplicates`
          : null,
    })
    .select("id")
    .single();

  if (batchError || !batch) return { ok: false, error: "batch_persist_failed" };
  const batchId = (batch as { id: string }).id;

  const rowInserts = preview.rows.map((r) => ({
    batch_id: batchId,
    organization_id: input.organizationId,
    platform: r.platform,
    handle: r.handle,
    display_name: r.displayName,
    page_url: r.pageUrl,
    region_id: r.regionId,
    category: r.category,
    row_error: r.rowError,
  }));

  if (rowInserts.length > 0) {
    const { error: rowsError } = await supabase
      .from("regional_media_import_rows")
      .insert(rowInserts);
    if (rowsError) return { ok: false, error: "rows_persist_failed" };
  }

  let applied = 0;
  for (const r of preview.rows) {
    if (r.rowError || r.duplicate || !r.handle) continue;
    const { data: page, error: pageError } = await supabase
      .from("regional_media_pages")
      .insert({
        organization_id: input.organizationId,
        owner_user_id: input.createdBy,
        display_name: r.displayName || r.handle,
        platform: r.platform,
        handle: r.handle,
        page_url: r.pageUrl,
        category: r.category ?? "other",
        visibility: "directory",
        status: "pending_review",
        directory_opt_in: false,
        ownership_verified: false,
        headline: input.fixtureMode ? "local-dev-fixture · not a live media page" : null,
      })
      .select("id")
      .single();
    if (pageError || !page) continue;
    applied += 1;
    if (r.regionId) {
      await supabase.from("regional_media_page_regions").insert({
        page_id: (page as { id: string }).id,
        region_id: r.regionId,
        organization_id: input.organizationId,
      });
    }
  }

  return {
    ok: true,
    batchId,
    preview: preview.rows,
    errorCount: preview.errorCount,
    duplicateCount: preview.duplicateCount,
    applied,
  };
}
