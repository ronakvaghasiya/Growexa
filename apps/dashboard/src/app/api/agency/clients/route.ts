import { NextResponse } from "next/server";
import { evaluateAgencyGates, assertClientsAllowed } from "@/lib/agency/gates";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";
import { loadAgencyClientLinks } from "@/lib/agency/data";

/**
 * Agency client links — fail-closed without agencyClientsLive + Supabase.
 * Never invents client rows.
 */
export async function GET(request: Request) {
  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: dashboardSupabaseReady(),
  });

  try {
    assertClientsAllowed(gates);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_clients_gated";
    const status = msg === "supabase_unconfigured" ? 503 : 403;
    return NextResponse.json(
      { ok: false, error: msg, agencyClientsLive: gates.agencyClientsLiveFlag },
      { status },
    );
  }

  const url = new URL(request.url);
  const agencyOrganizationId = url.searchParams.get("agencyOrganizationId")?.trim();
  if (!agencyOrganizationId) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const { available, links } = await loadAgencyClientLinks(agencyOrganizationId);
  if (!available) {
    return NextResponse.json(
      { ok: false, error: "unavailable", clients: [] },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    clients: links,
    agencyClientsLive: gates.agencyClientsLiveFlag,
  });
}
