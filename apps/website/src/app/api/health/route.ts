import { NextResponse } from "next/server";
import { buildHealthPayload, healthHttpStatus } from "@growexa/observability/health";

export const dynamic = "force-dynamic";

/** Liveness for website — no secrets, no upstream dependency required. */
export async function GET() {
  const payload = buildHealthPayload({
    service: "website",
    env: process.env.GROWEXA_ENV ?? process.env.NODE_ENV,
  });
  return NextResponse.json(payload, { status: healthHttpStatus(payload) });
}
