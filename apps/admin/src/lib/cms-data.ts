import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export type CmsDocumentRow = {
  id: string;
  kind: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  status: string;
  version: number;
  publishedAt: string | null;
  updatedAt: string;
};

export type CmsVersionRow = {
  id: string;
  version: number;
  title: string;
  statusSnapshot: string;
  createdAt: string;
};

export async function listCmsDocuments(input: {
  q?: string;
  status?: string;
  kind?: string;
  page: number;
  pageSize?: number;
}): Promise<{ rows: CmsDocumentRow[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const pageSize = input.pageSize ?? 20;
  const from = Math.max(0, (input.page - 1) * pageSize);
  const supabase = await createAdminSupabase();

  let query = supabase
    .from("cms_documents")
    .select(
      "id, kind, slug, title, summary, body, status, version, published_at, updated_at",
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (input.status && input.status !== "all") query = query.eq("status", input.status);
  if (input.kind && input.kind !== "all") query = query.eq("kind", input.kind);
  if (input.q?.trim()) query = query.or(`title.ilike.%${input.q.trim()}%,slug.ilike.%${input.q.trim()}%`);

  const { data, count, error } = await query;
  if (error || !data) return { rows: [], total: 0 };

  return {
    total: count ?? data.length,
    rows: data.map((row) => ({
      id: row.id as string,
      kind: row.kind as string,
      slug: row.slug as string,
      title: row.title as string,
      summary: row.summary as string,
      body: row.body as string,
      status: row.status as string,
      version: row.version as number,
      publishedAt: (row.published_at as string | null) ?? null,
      updatedAt: row.updated_at as string,
    })),
  };
}

export async function getCmsDocument(id: string): Promise<{
  document: CmsDocumentRow | null;
  versions: CmsVersionRow[];
}> {
  if (!adminSupabaseReady()) return { document: null, versions: [] };
  const supabase = await createAdminSupabase();
  const { data: doc } = await supabase
    .from("cms_documents")
    .select("id, kind, slug, title, summary, body, status, version, published_at, updated_at")
    .eq("id", id)
    .maybeSingle();

  if (!doc) return { document: null, versions: [] };

  const { data: versions } = await supabase
    .from("cms_document_versions")
    .select("id, version, title, status_snapshot, created_at")
    .eq("document_id", id)
    .order("version", { ascending: false })
    .limit(50);

  return {
    document: {
      id: doc.id as string,
      kind: doc.kind as string,
      slug: doc.slug as string,
      title: doc.title as string,
      summary: doc.summary as string,
      body: doc.body as string,
      status: doc.status as string,
      version: doc.version as number,
      publishedAt: (doc.published_at as string | null) ?? null,
      updatedAt: doc.updated_at as string,
    },
    versions: (versions ?? []).map((v) => ({
      id: v.id as string,
      version: v.version as number,
      title: v.title as string,
      statusSnapshot: v.status_snapshot as string,
      createdAt: v.created_at as string,
    })),
  };
}
