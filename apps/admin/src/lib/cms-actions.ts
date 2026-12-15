"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validateCmsStatus, validateCmsUpsert } from "./cms-validate";
import { requireAdminSession } from "./session";
import { adminSupabaseReady, createAdminSupabase } from "./supabase";

export async function adminUpsertCmsAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:cms:publish");
  if (!adminSupabaseReady()) return;

  const parsed = validateCmsUpsert({
    id: String(formData.get("id") ?? ""),
    kind: String(formData.get("kind") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    title: String(formData.get("title") ?? ""),
    summary: String(formData.get("summary") ?? ""),
    body: String(formData.get("body") ?? ""),
  });
  if (!parsed.ok) return;

  const supabase = await createAdminSupabase();
  const { data, error } = await supabase.rpc("admin_upsert_cms_document", {
    p_id: parsed.value.id,
    p_kind: parsed.value.kind,
    p_slug: parsed.value.slug,
    p_title: parsed.value.title,
    p_summary: parsed.value.summary,
    p_body: parsed.value.body,
  });

  if (error || !data) return;

  const id = String(data);
  revalidatePath("/admin/cms");
  revalidatePath(`/admin/cms/${id}`);
  redirect(`/admin/cms/${id}`);
}

export async function adminSetCmsStatusAction(formData: FormData): Promise<void> {
  await requireAdminSession("admin:cms:publish");
  if (!adminSupabaseReady()) return;

  const id = String(formData.get("id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  if (!id || !validateCmsStatus(status)) return;

  const supabase = await createAdminSupabase();
  await supabase.rpc("admin_set_cms_document_status", {
    p_id: id,
    p_status: status,
  });

  revalidatePath("/admin/cms");
  revalidatePath(`/admin/cms/${id}`);
}
