/**
 * Marketplace Supabase repository — directory reads + catalog writes.
 * Never invents follower counts or GMV; RLS enforces tenant + directory rules.
 */
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { discoveryOffset, parseDiscoveryFilters } from "./filters";
import type {
  DiscoveryFilters,
  DiscoveryPage,
  DiscoverySort,
  OwnerCreatorProfile,
  PublicCreatorProfile,
} from "./types";
import { getMarketplaceGates } from "./service";

type ProfileRow = {
  id: string;
  organization_id: string;
  owner_user_id?: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  niche: string | null;
  region: string | null;
  language_codes: string[] | null;
  category_id: string | null;
  platforms: string[] | null;
  portfolio_urls: string[] | null;
  visibility: PublicCreatorProfile["visibility"];
  status: PublicCreatorProfile["status"];
  directory_opt_in: boolean;
  private_email?: string | null;
  private_phone?: string | null;
  rejection_reason?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
};

function toPublic(row: ProfileRow): PublicCreatorProfile {
  return {
    id: row.id,
    organizationId: row.organization_id,
    displayName: row.display_name,
    headline: row.headline,
    bio: row.bio,
    niche: row.niche,
    region: row.region,
    languageCodes: row.language_codes ?? [],
    categoryId: row.category_id,
    platforms: row.platforms ?? [],
    portfolioUrls: row.portfolio_urls ?? [],
    visibility: row.visibility,
    status: row.status,
    directoryOptIn: row.directory_opt_in,
  };
}

function toOwner(row: ProfileRow): OwnerCreatorProfile {
  return {
    ...toPublic(row),
    ownerUserId: row.owner_user_id ?? "",
    privateEmail: row.private_email ?? null,
    privatePhone: row.private_phone ?? null,
    rejectionReason: row.rejection_reason ?? null,
  };
}

function orderClause(sort: DiscoverySort): { column: string; ascending: boolean } {
  switch (sort) {
    case "name_asc":
      return { column: "display_name", ascending: true };
    case "updated_desc":
      return { column: "updated_at", ascending: false };
    case "published_desc":
      return { column: "published_at", ascending: false };
    case "id":
    default:
      return { column: "id", ascending: true };
  }
}

/**
 * Paginated directory of opted-in published profiles via RLS.
 */
export async function fetchDirectoryProfiles(
  filters: DiscoveryFilters,
): Promise<DiscoveryPage | { error: string }> {
  const gates = getMarketplaceGates();
  const parsed = parseDiscoveryFilters(filters);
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
  const from = discoveryOffset(f);
  const to = from + f.pageSize - 1;
  const order = orderClause(f.sort);

  let query = supabase
    .from("marketplace_creator_profiles")
    .select(
      "id, organization_id, display_name, headline, bio, niche, region, language_codes, category_id, platforms, portfolio_urls, visibility, status, directory_opt_in, published_at, updated_at",
      { count: "exact" },
    )
    .eq("directory_opt_in", true)
    .eq("status", "published")
    .in("visibility", ["directory", "public"]);

  if (f.categoryId) query = query.eq("category_id", f.categoryId);
  if (f.region) query = query.ilike("region", f.region);
  if (f.language) query = query.contains("language_codes", [f.language]);
  if (f.platform) query = query.contains("platforms", [f.platform]);
  if (f.q) {
    query = query.or(
      `display_name.ilike.%${f.q}%,headline.ilike.%${f.q}%,niche.ilike.%${f.q}%`,
    );
  }

  query = query.order(order.column, { ascending: order.ascending, nullsFirst: false }).range(from, to);

  const { data, count, error } = await query;
  if (error) {
    return {
      items: [],
      page: f.page,
      pageSize: f.pageSize,
      total: 0,
      emptyReason: "none",
    };
  }

  const items = ((data ?? []) as ProfileRow[]).map(toPublic);
  const total = count ?? 0;
  return {
    items,
    page: f.page,
    pageSize: f.pageSize,
    total,
    emptyReason: total === 0 ? "none" : null,
  };
}

export async function fetchOwnerProfile(
  organizationId: string,
): Promise<OwnerCreatorProfile | null> {
  if (!dashboardSupabaseReady()) return null;
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("marketplace_creator_profiles")
    .select(
      "id, organization_id, owner_user_id, display_name, headline, bio, niche, region, language_codes, category_id, platforms, portfolio_urls, visibility, status, directory_opt_in, private_email, private_phone, rejection_reason",
    )
    .eq("organization_id", organizationId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return toOwner(data as ProfileRow);
}

export async function upsertOwnerProfile(input: {
  organizationId: string;
  ownerUserId: string;
  draft: {
    displayName: string;
    headline?: string | null;
    bio?: string | null;
    niche?: string | null;
    region?: string | null;
    languageCodes?: string[];
    categoryId?: string | null;
    platforms?: string[];
    portfolioUrls?: string[];
    visibility?: PublicCreatorProfile["visibility"];
    status?: PublicCreatorProfile["status"];
    directoryOptIn?: boolean;
    privateEmail?: string | null;
    privatePhone?: string | null;
  };
  existingId?: string | null;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!dashboardSupabaseReady()) return { ok: false, error: "supabase_unconfigured" };
  const supabase = await createDashboardSupabase();
  const row = {
    organization_id: input.organizationId,
    owner_user_id: input.ownerUserId,
    display_name: input.draft.displayName,
    headline: input.draft.headline ?? null,
    bio: input.draft.bio ?? null,
    niche: input.draft.niche ?? null,
    region: input.draft.region ?? null,
    language_codes: input.draft.languageCodes ?? [],
    category_id: input.draft.categoryId ?? null,
    platforms: input.draft.platforms ?? [],
    portfolio_urls: input.draft.portfolioUrls ?? [],
    visibility: input.draft.visibility ?? "private",
    status: input.draft.status ?? "draft",
    directory_opt_in: input.draft.directoryOptIn ?? false,
    private_email: input.draft.privateEmail ?? null,
    private_phone: input.draft.privatePhone ?? null,
    published_at:
      input.draft.status === "published" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  if (input.existingId) {
    const { error } = await supabase
      .from("marketplace_creator_profiles")
      .update(row)
      .eq("id", input.existingId)
      .eq("organization_id", input.organizationId);
    if (error) return { ok: false, error: "persist_failed" };
    return { ok: true, id: input.existingId };
  }

  const { data, error } = await supabase
    .from("marketplace_creator_profiles")
    .insert(row)
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "persist_failed" };
  return { ok: true, id: (data as { id: string }).id };
}

export async function fetchCategories(): Promise<
  Array<{ id: string; slug: string; name: string }>
> {
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("marketplace_categories")
    .select("id, slug, name")
    .eq("active", true)
    .order("name");
  if (error) return [];
  return (data ?? []) as Array<{ id: string; slug: string; name: string }>;
}
