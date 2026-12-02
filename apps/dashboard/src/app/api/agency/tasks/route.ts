import { NextResponse } from "next/server";
import { evaluateAgencyGates, assertTasksAllowed } from "@/lib/agency/gates";
import { validateTaskCreate } from "@/lib/agency/tasks";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { dashboardSupabaseReady } from "@/lib/supabase";

/** Agency tasks — fail-closed; validates input only without inventing rows. */
export async function POST(request: Request) {
  const gates = evaluateAgencyGates({
    agencyClientsLive: isFeatureEnabled("agencyClientsLive"),
    supabaseReady: dashboardSupabaseReady(),
  });

  try {
    assertTasksAllowed(gates);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "agency_tasks_gated";
    const status = msg === "supabase_unconfigured" ? 503 : 403;
    return NextResponse.json({ ok: false, error: msg }, { status });
  }

  let body: { title?: string; description?: string | null; dueAt?: string | null };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const valid = validateTaskCreate({
    title: String(body.title ?? ""),
    description: body.description,
    dueAt: body.dueAt,
  });
  if (!valid.ok) {
    return NextResponse.json({ ok: false, error: valid.error }, { status: 400 });
  }

  return NextResponse.json(
    {
      ok: false,
      error: "persistence_requires_session",
      message: "Task validated; write path needs authorized client link + assignee.",
    },
    { status: 501 },
  );
}
