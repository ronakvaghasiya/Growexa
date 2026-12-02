import { NextResponse } from "next/server";
import { getMarketplaceGates, prepareProfileUpdate } from "@/lib/marketplace";

export const runtime = "nodejs";

/** Profile mutations stay fail-closed until marketplaceLive. */
export async function POST(request: Request) {
  const gates = getMarketplaceGates();
  if (!gates.marketplaceLiveFlag) {
    return NextResponse.json(
      { error: "marketplace_gated", reasons: gates.reasons },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const draft = (body ?? {}) as Record<string, unknown>;
  const actorUserId = typeof draft.actorUserId === "string" ? draft.actorUserId : "";
  const ownerUserId = typeof draft.ownerUserId === "string" ? draft.ownerUserId : "";
  const orgRole = draft.orgRole === "owner" || draft.orgRole === "admin" || draft.orgRole === "member"
    ? draft.orgRole
    : "member";

  const prepared = prepareProfileUpdate({
    actorUserId,
    ownerUserId,
    orgRole,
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
      status: draft.status as "draft" | "pending_review" | "published" | "rejected" | "suspended" | undefined,
    },
  });

  if (!prepared.ok) {
    const status = prepared.error === "forbidden" ? 403 : 400;
    return NextResponse.json({ error: prepared.error }, { status });
  }

  // Persistence deferred until live marketplace + Supabase session wiring
  return NextResponse.json({ ok: true, gatedPersist: true, value: prepared.value });
}
