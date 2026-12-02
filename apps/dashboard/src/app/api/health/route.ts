import { NextResponse } from "next/server";
import { buildHealthPayload, healthHttpStatus } from "@growexa/observability/health";
import { dashboardSupabaseReady } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/** Readiness for dashboard — reports supabase configured boolean only, never keys. */
export async function GET() {
  const payload = buildHealthPayload({
    service: "dashboard",
    env: process.env.GROWEXA_ENV ?? process.env.NODE_ENV,
    supabaseConfigured: dashboardSupabaseReady(),
  });
  return NextResponse.json(payload, { status: healthHttpStatus(payload) });
}
