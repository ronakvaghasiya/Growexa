import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export type VerificationQueueKind = "marketplace" | "regional";

export type AdminVerificationRequest = {
  id: string;
  kind: VerificationQueueKind;
  organizationId: string;
  status: string;
  evidencePath: string;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function listVerificationRequests(input: {
  kind?: VerificationQueueKind | "all";
  status?: string;
  page: number;
  pageSize?: number;
}): Promise<{ rows: AdminVerificationRequest[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const pageSize = input.pageSize ?? 20;
  const kind = input.kind ?? "all";
  const status = input.status && input.status !== "all" ? input.status : null;

  const marketplace =
    kind === "all" || kind === "marketplace"
      ? await fetchMarketplace(status)
      : [];
  const regional =
    kind === "all" || kind === "regional" ? await fetchRegional(status) : [];

  const merged = [...marketplace, ...regional].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
  const total = merged.length;
  const from = Math.max(0, (input.page - 1) * pageSize);
  return { total, rows: merged.slice(from, from + pageSize) };
}

export async function getVerificationRequest(
  kind: VerificationQueueKind,
  id: string,
): Promise<AdminVerificationRequest | null> {
  if (!adminSupabaseReady()) return null;
  if (kind === "marketplace") {
    const rows = await fetchMarketplace(null, id);
    return rows[0] ?? null;
  }
  const rows = await fetchRegional(null, id);
  return rows[0] ?? null;
}

async function fetchMarketplace(
  status: string | null,
  id?: string,
): Promise<AdminVerificationRequest[]> {
  const supabase = await createAdminSupabase();
  let query = supabase
    .from("marketplace_verification_requests")
    .select(
      "id, organization_id, status, evidence_storage_path, rejection_reason, reviewed_at, created_at, updated_at",
    )
    .order("updated_at", { ascending: false })
    .limit(id ? 1 : 200);

  if (id) query = query.eq("id", id);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id as string,
    kind: "marketplace" as const,
    organizationId: row.organization_id as string,
    status: row.status as string,
    evidencePath: row.evidence_storage_path as string,
    rejectionReason: (row.rejection_reason as string | null) ?? null,
    reviewedAt: (row.reviewed_at as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }));
}

async function fetchRegional(
  status: string | null,
  id?: string,
): Promise<AdminVerificationRequest[]> {
  const supabase = await createAdminSupabase();
  let query = supabase
    .from("regional_media_verification_requests")
    .select(
      "id, organization_id, status, evidence_storage_path, rejection_reason, reviewed_at, created_at, updated_at",
    )
    .order("updated_at", { ascending: false })
    .limit(id ? 1 : 200);

  if (id) query = query.eq("id", id);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id as string,
    kind: "regional" as const,
    organizationId: row.organization_id as string,
    status: row.status as string,
    evidencePath: row.evidence_storage_path as string,
    rejectionReason: (row.rejection_reason as string | null) ?? null,
    reviewedAt: (row.reviewed_at as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }));
}
