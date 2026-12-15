import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getMarketplaceGates, prepareProfileUpdate } from "@/lib/marketplace";
import { fetchOwnerProfile, upsertOwnerProfile } from "@/lib/marketplace/repo";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/** Owner profile read — org-scoped. */
export async function GET() {
  const workspace = await requireDashboardWorkspace("/app/creator");
  const gates = getMarketplaceGates();
  if (!gates.directoryReadAllowed && !gates.catalogWriteAllowed) {
    return NextResponse.json(
      { error: "marketplace_gated", reasons: gates.reasons },
      { status: 503 },
    );
  }
  const profile = await fetchOwnerProfile(workspace.active.organizationId);
  return NextResponse.json({ profile, gates: { catalogWriteAllowed: gates.catalogWriteAllowed } });
}

/** Profile mutations — localCatalogWrites or marketplaceLive; persists to Supabase. */
export async function POST(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/creator");
  const gates = getMarketplaceGates();
  if (!gates.catalogWriteAllowed) {
    return NextResponse.json(
      { error: "marketplace_gated", reasons: gates.reasons },
      { status: 503 },
    );
  }

  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const draft = (body ?? {}) as Record<string, unknown>;
  const prepared = prepareProfileUpdate({
    actorUserId: workspace.userId,
    ownerUserId: workspace.userId,
    orgRole: workspace.active.role === "owner" || workspace.active.role === "admin"
      ? workspace.active.role
      : "member",
    draft: {
      displayName: typeof draft.displayName === "string" ? draft.displayName : "",
      headline: draft.headline as string | null | undefined,
      bio: draft.bio as string | null | undefined,
      niche: draft.niche as string | null | undefined,
      region: draft.region as string | null | undefined,
      languageCodes: draft.languageCodes as string[] | undefined,
      categoryId: draft.categoryId as string | null | undefined,
      platforms: draft.platforms as string[] | undefined,
      portfolioUrls: draft.portfolioUrls as string[] | undefined,
      privateEmail: draft.privateEmail as string | null | undefined,
      privatePhone: draft.privatePhone as string | null | undefined,
      visibility: draft.visibility as "private" | "org" | "directory" | "public" | undefined,
      directoryOptIn: Boolean(draft.directoryOptIn),
      status: draft.status as
        | "draft"
        | "pending_review"
        | "published"
        | "rejected"
        | "suspended"
        | undefined,
    },
  });

  if (!prepared.ok) {
    const status = prepared.error === "forbidden" ? 403 : 400;
    return NextResponse.json({ error: prepared.error }, { status });
  }

  const existing = await fetchOwnerProfile(workspace.active.organizationId);
  const persisted = await upsertOwnerProfile({
    organizationId: workspace.active.organizationId,
    ownerUserId: workspace.userId,
    draft: prepared.value,
    existingId: existing?.id ?? null,
  });

  if (!persisted.ok) {
    return NextResponse.json({ error: persisted.error }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    id: persisted.id,
    commercialLive: gates.marketplaceLiveFlag,
    localCatalogWrites: gates.localCatalogWritesFlag,
  });
}
