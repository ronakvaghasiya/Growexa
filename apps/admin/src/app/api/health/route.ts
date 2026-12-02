import { NextResponse } from "next/server";
import { buildHealthPayload, healthHttpStatus } from "@growexa/observability/health";
import { adminSupabaseReady } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/** Readiness for admin — reports supabase configured boolean only, never keys. */
export async function GET() {
  const payload = buildHealthPayload({
    service: "admin",
    env: process.env.GROWEXA_ENV ?? process.env.NODE_ENV,
    supabaseConfigured: adminSupabaseReady(),
  });
  return NextResponse.json(payload, { status: healthHttpStatus(payload) });
}
