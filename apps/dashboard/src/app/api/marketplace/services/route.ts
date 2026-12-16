import { NextResponse } from "next/server";
import { can } from "@growexa/auth";
import { getMarketplaceGates, prepareServiceUpsert } from "@/lib/marketplace";
import {
  fetchOwnerProfile,
  fetchOwnerServices,
  upsertOwnerService,
} from "@/lib/marketplace/repo";
import { buildPrincipal } from "@/lib/nav";
import { requireDashboardWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

export async function GET() {
  const workspace = await requireDashboardWorkspace("/app/creator/services");
  const gates = getMarketplaceGates();
  if (!gates.directoryReadAllowed && !gates.servicesAllowed) {
    return NextResponse.json({ error: "marketplace_gated", reasons: gates.reasons }, { status: 503 });
  }
  const services = await fetchOwnerServices(workspace.active.organizationId);
  return NextResponse.json({
    services,
    gates: { servicesAllowed: gates.servicesAllowed, commercialLive: gates.marketplaceLiveFlag },
  });
}

export async function POST(request: Request) {
  const workspace = await requireDashboardWorkspace("/app/creator/services");
  const gates = getMarketplaceGates();
  if (!gates.servicesAllowed) {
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

  const profile = await fetchOwnerProfile(workspace.active.organizationId);
  if (!profile) {
    return NextResponse.json({ error: "profile_required" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const prepared = prepareServiceUpsert({
    draft: {
      title: typeof body.title === "string" ? body.title : "",
      description: body.description as string | null | undefined,
      deliverables: body.deliverables as string[] | undefined,
      priceMinor: typeof body.priceMinor === "number" ? body.priceMinor : Number(body.priceMinor),
      currency: typeof body.currency === "string" ? body.currency : "INR",
      availabilityNote: body.availabilityNote as string | null | undefined,
      status: body.status as "draft" | "published" | "archived" | undefined,
    },
  });
  if (!prepared.ok) {
    return NextResponse.json({ error: prepared.error }, { status: 400 });
  }

  const persisted = await upsertOwnerService({
    organizationId: workspace.active.organizationId,
    profileId: profile.id,
    draft: prepared.value,
    existingId: typeof body.id === "string" ? body.id : null,
  });
  if (!persisted.ok) {
    return NextResponse.json({ error: persisted.error }, { status: 500 });
  }
  return NextResponse.json({
    ok: true,
    id: persisted.id,
    commercialLive: gates.marketplaceLiveFlag,
  });
}
