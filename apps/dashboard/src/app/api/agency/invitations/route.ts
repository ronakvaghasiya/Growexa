import { NextResponse } from "next/server";
import { evaluateAgencyGates, assertTeamAllowed } from "@/lib/agency/gates";
import { validateInvitationCreate, defaultInvitationExpiry } from "@/lib/agency/invitations";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";
import type { AgencyTeamRole } from "@/lib/agency/types";

/** Team invitations — fail-closed; single-use + expiry validated in domain. */
export async function POST(request: Request) {
  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: dashboardSupabaseReady(),
  });

  try {
    assertTeamAllowed(gates);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_team_gated";
    const status = msg === "supabase_unconfigured" ? 503 : 403;
    return NextResponse.json({ ok: false, error: msg }, { status });
  }

  let body: {
    email?: string;
    teamRole?: AgencyTeamRole;
    expiresAt?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const now = new Date();
  const expiresAt = body.expiresAt ?? defaultInvitationExpiry(now, 7);
  const valid = validateInvitationCreate({
    email: String(body.email ?? ""),
    teamRole: (body.teamRole ?? "staff") as AgencyTeamRole,
    expiresAt,
    now: now.toISOString(),
  });
  if (!valid.ok) {
    return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });
  }

  // Persistence requires authenticated session + RLS — scaffolding validates only.
  return NextResponse.json(
    {
      ok: false,
      error: "persistence_requires_session",
      message: "Invitation validated; write path needs authenticated Supabase session + seat quota.",
    },
    { status: 501 },
  );
}
