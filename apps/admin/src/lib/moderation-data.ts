import { createAdminSupabase, adminSupabaseReady } from "./supabase";

export type AdminModerationReview = {
  id: string;
  organizationId: string;
  profileId: string;
  campaignId: string;
  rating: number;
  body: string | null;
  status: string;
  abuseReportReason: string | null;
  moderatedAt: string | null;
  createdAt: string;
};

export async function listModerationReviews(input: {
  status?: string;
  page: number;
  pageSize?: number;
}): Promise<{ rows: AdminModerationReview[]; total: number }> {
  if (!adminSupabaseReady()) return { rows: [], total: 0 };
  const pageSize = input.pageSize ?? 20;
  const from = Math.max(0, (input.page - 1) * pageSize);
  const supabase = await createAdminSupabase();

  let query = supabase
    .from("marketplace_reviews")
    .select(
      "id, organization_id, profile_id, campaign_id, rating, body, status, abuse_report_reason, moderated_at, created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1);

  if (input.status && input.status !== "all") {
    query = query.eq("status", input.status);
  } else {
    query = query.in("status", ["pending", "reported"]);
  }

  const { data, count, error } = await query;
  if (error || !data) return { rows: [], total: 0 };

  return {
    total: count ?? data.length,
    rows: data.map((row) => ({
      id: row.id as string,
      organizationId: row.organization_id as string,
      profileId: row.profile_id as string,
      campaignId: row.campaign_id as string,
      rating: row.rating as number,
      body: (row.body as string | null) ?? null,
      status: row.status as string,
      abuseReportReason: (row.abuse_report_reason as string | null) ?? null,
      moderatedAt: (row.moderated_at as string | null) ?? null,
      createdAt: row.created_at as string,
    })),
  };
}

export async function getModerationReview(
  id: string,
): Promise<AdminModerationReview | null> {
  if (!adminSupabaseReady()) return null;
  const supabase = await createAdminSupabase();
  const { data } = await supabase
    .from("marketplace_reviews")
    .select(
      "id, organization_id, profile_id, campaign_id, rating, body, status, abuse_report_reason, moderated_at, created_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (!data) return null;
  return {
    id: data.id as string,
    organizationId: data.organization_id as string,
    profileId: data.profile_id as string,
    campaignId: data.campaign_id as string,
    rating: data.rating as number,
    body: (data.body as string | null) ?? null,
    status: data.status as string,
    abuseReportReason: (data.abuse_report_reason as string | null) ?? null,
    moderatedAt: (data.moderated_at as string | null) ?? null,
    createdAt: data.created_at as string,
  };
}
