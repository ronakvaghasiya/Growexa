import { NextResponse } from "next/server";
import { getRegionalMediaGates, prepareRegistration } from "@/lib/regional-media";

export const runtime = "nodejs";

/** Media page registration — fail-closed until regionalMediaLive. */
export async function POST(request: Request) {
  const gates = getRegionalMediaGates();
  if (!gates.registrationAllowed) {
    return NextResponse.json(
      { error: "regional_media_gated", reasons: gates.reasons },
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
  const orgRole =
    draft.orgRole === "owner" || draft.orgRole === "admin" || draft.orgRole === "member"
      ? draft.orgRole
      : "member";

  const prepared = prepareRegistration({
    actorUserId,
    ownerUserId,
    orgRole,
    existingHandles: [],
    draft: {
      displayName: typeof draft.displayName === "string" ? draft.displayName : "",
      headline: draft.headline as string | null | undefined,
      bio: draft.bio as string | null | undefined,
      platform: typeof draft.platform === "string" ? draft.platform : "",
      handle: typeof draft.handle === "string" ? draft.handle : "",
      pageUrl: draft.pageUrl as string | null | undefined,
      category: draft.category as string | undefined,
      regionIds: draft.regionIds as string[] | undefined,
      privateEmail: draft.privateEmail as string | null | undefined,
      privatePhone: draft.privatePhone as string | null | undefined,
      visibility: draft.visibility as "private" | "org" | "directory" | "public" | undefined,
      status: draft.status as
        | "draft"
        | "pending_review"
        | "published"
        | "rejected"
        | "suspended"
        | "unpublished"
        | undefined,
    },
  });

  if (!prepared.ok) {
    const status = prepared.error === "forbidden" ? 403 : 400;
    return NextResponse.json({ error: prepared.error }, { status });
  }

  // Persistence deferred until live flag + Supabase session wiring
  return NextResponse.json({ ok: true, gatedPersist: true, value: prepared.value });
}
