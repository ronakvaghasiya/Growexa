"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseRegionalMediaCsv, previewImportRows } from "./regional-import-csv";
import { requireAdminSession } from "./session";
import { adminSupabaseReady, createAdminSupabase } from "./supabase";

function truthy(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "approved";
}

function importAllowed(): boolean {
  return (
    truthy(process.env.GROWEXA_REGIONAL_MEDIA_IMPORT_LIVE) ||
    truthy(process.env.GROWEXA_REGIONAL_MEDIA_IMPORT_FIXTURE)
  );
}

function deny(code: string): never {
  redirect(`/admin/media/import?error=${code}`);
}

export async function commitRegionalMediaCsvAction(formData: FormData) {
  const session = await requireAdminSession("admin:media:moderate");
  if (!importAllowed()) deny("import_gated");
  if (!adminSupabaseReady()) deny("supabase_unconfigured");

  const csvText = String(formData.get("csv") ?? "");
  const sourceName = String(formData.get("sourceName") ?? "").trim();
  const sourceDate = String(formData.get("sourceDate") ?? "").trim();
  const permissionNote = String(formData.get("permissionNote") ?? "").trim();
  const organizationId = String(formData.get("organizationId") ?? "").trim();
  const fixtureMode =
    String(formData.get("fixtureMode") ?? "") === "1" ||
    truthy(process.env.GROWEXA_REGIONAL_MEDIA_IMPORT_FIXTURE);

  if (!organizationId) deny("missing_organization");

  const parsed = parseRegionalMediaCsv(csvText);
  if (!parsed.ok) deny(parsed.error);

  const supabase = await createAdminSupabase();
  const { data: existing } = await supabase
    .from("regional_media_pages")
    .select("platform, handle")
    .limit(10000);

  const preview = previewImportRows({
    sourceName,
    sourceDate,
    permissionNote,
    rows: parsed.rows,
    existingHandles: (existing ?? []) as Array<{ platform: string; handle: string }>,
  });
  if (!preview.ok) deny(preview.error);

  const labeledSource = fixtureMode ? `[local-dev-fixture] ${sourceName}` : sourceName;
  const { data: batch, error: batchError } = await supabase
    .from("regional_media_import_batches")
    .insert({
      organization_id: organizationId,
      source_name: labeledSource,
      source_date: sourceDate,
      permission_note: permissionNote,
      status: "applied",
      created_by: session.userId,
      error_summary:
        preview.errorCount > 0
          ? `${preview.errorCount} row errors; ${preview.duplicateCount} duplicates`
          : null,
    })
    .select("id")
    .single();
  if (batchError || !batch) deny("batch_persist_failed");
  const batchId = (batch as { id: string }).id;

  if (preview.rows.length > 0) {
    const { error: rowsError } = await supabase.from("regional_media_import_rows").insert(
      preview.rows.map((r) => ({
        batch_id: batchId,
        organization_id: organizationId,
        platform: r.platform,
        handle: r.handle,
        display_name: r.displayName ?? null,
        page_url: r.pageUrl ?? null,
        region_id: r.regionId ?? null,
        category: r.category ?? null,
        row_error: r.rowError,
      })),
    );
    if (rowsError) deny("persist_failed");
  }

  let applied = 0;
  for (const r of preview.rows) {
    if (r.rowError || r.duplicate || !r.handle) continue;
    const { data: page, error } = await supabase
      .from("regional_media_pages")
      .insert({
        organization_id: organizationId,
        owner_user_id: session.userId,
        display_name: r.displayName || r.handle,
        platform: r.platform,
        handle: r.handle,
        page_url: r.pageUrl || null,
        category: r.category ?? "other",
        visibility: "private",
        status: "pending_review",
        directory_opt_in: false,
        ownership_verified: false,
        headline: fixtureMode ? "local-dev-fixture · not a live media page" : null,
      })
      .select("id")
      .single();
    if (error || !page) continue;
    applied += 1;
    if (r.regionId) {
      const { error: regionError } = await supabase.from("regional_media_page_regions").insert({
        page_id: (page as { id: string }).id,
        region_id: r.regionId,
        organization_id: organizationId,
      });
      if (regionError) deny("persist_failed");
    }
  }

  revalidatePath("/admin/media");
  revalidatePath("/admin/media/import");
  redirect(`/admin/media/import?applied=${applied}&batch=${batchId}`);
}
