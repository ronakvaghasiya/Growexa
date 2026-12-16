import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getMarketplaceGates, prepareShortlistAdd } from "@/lib/marketplace";
import {
  addOrgShortlist,
  fetchDirectoryProfiles,
  fetchOrgShortlist,
  removeOrgShortlist,
} from "@/lib/marketplace/repo";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

export async function GET() {
  const workspace = await requireDashboardWorkspace("/app/brand/shortlist");
  const gates = getMarketplaceGates();
  if (!gates.directoryReadAllowed && !gates.shortlistAllowed) {
    return NextResponse.json({ error: "marketplace_gated", reasons: gates.reasons }, { status: 503 });
  }
  const items = await fetchOrgShortlist(workspace.active.organizationId);
  return NextResponse.json({
    items,
    gates: { shortlistAllowed: gates.shortlistAllowed, commercialLive: gates.marketplaceLiveFlag },
  });
}

export async function POST(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/brand/shortlist");
  const gates = getMarketplaceGates();
  if (!gates.shortlistAllowed) {
    return NextResponse.json({ error: "marketplace_gated", reasons: gates.reasons }, { status: 503 });
  }
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const action = body.action === "remove" ? "remove" : "add";
  const creatorProfileId = typeof body.creatorProfileId === "string" ? body.creatorProfileId : "";

  if (action === "remove") {
    const removed = await removeOrgShortlist({
      organizationId: workspace.active.organizationId,
      creatorProfileId,
    });
    if (!removed.ok) return NextResponse.json({ error: removed.error }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  const existing = await fetchOrgShortlist(workspace.active.organizationId);
  const directory = await fetchDirectoryProfiles({ page: 1, pageSize: 100, sort: "id" });
  const directoryIds = new Set(
    "error" in directory ? [] : directory.items.map((p) => p.id),
  );

  const prepared = prepareShortlistAdd({
    organizationId: workspace.active.organizationId,
    creatorProfileId,
    existing: existing.map((e) => ({
      organizationId: workspace.active.organizationId,
      creatorProfileId: e.creatorProfileId,
    })),
    directoryIds,
  });
  if (!prepared.ok) {
    return NextResponse.json({ error: prepared.error }, { status: 400 });
  }

  const added = await addOrgShortlist({
    organizationId: workspace.active.organizationId,
    creatorProfileId,
    createdBy: workspace.userId,
    note: typeof body.note === "string" ? body.note : null,
  });
  if (!added.ok) return NextResponse.json({ error: added.error }, { status: 500 });
  return NextResponse.json({ ok: true, id: added.id, commercialLive: gates.marketplaceLiveFlag });
}
