import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getRegionalMediaGates, prepareRegistration } from "@/lib/regional-media";
import {
  fetchExistingHandles,
  insertRegionalMediaRegistration,
} from "@/lib/regional-media/repo";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

/** Media page registration — session-scoped; persists when registrationAllowed. */
export async function POST(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/media");
  const gates = getRegionalMediaGates();
  if (!gates.registrationAllowed) {
    return NextResponse.json(
      { error: "regional_media_gated", reasons: gates.reasons },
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
  const existingHandles = await fetchExistingHandles();

  const prepared = prepareRegistration({
    actorUserId: workspace.userId,
    ownerUserId: workspace.userId,
    orgRole:
      workspace.active.role === "owner" || workspace.active.role === "admin"
        ? workspace.active.role
        : "member",
    existingHandles,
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

  const persisted = await insertRegionalMediaRegistration({
    organizationId: workspace.active.organizationId,
    ownerUserId: workspace.userId,
    draft: prepared.value,
  });
  if (!persisted.ok) {
    return NextResponse.json({ error: persisted.error }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    id: persisted.id,
    value: prepared.value,
    commercialLive: gates.regionalMediaLiveFlag,
  });
}
