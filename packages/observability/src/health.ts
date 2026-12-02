export type HealthService = "website" | "dashboard" | "admin";

export type HealthStatus = "ok" | "degraded" | "unconfigured";

export type HealthPayload = {
  ok: boolean;
  status: HealthStatus;
  service: HealthService;
  env: string;
  checks: Record<string, "pass" | "fail" | "skip">;
  ts: string;
};

export function buildHealthPayload(input: {
  service: HealthService;
  env?: string;
  supabaseConfigured?: boolean;
  /** Never include secret values — only boolean readiness. */
  extraChecks?: Record<string, "pass" | "fail" | "skip">;
}): HealthPayload {
  const env = input.env ?? process.env.GROWEXA_ENV ?? process.env.NODE_ENV ?? "unknown";
  const checks: Record<string, "pass" | "fail" | "skip"> = {
    process: "pass",
    ...(input.extraChecks ?? {}),
  };

  if (input.service === "website") {
    checks.supabase = "skip";
  } else if (input.supabaseConfigured === undefined) {
    checks.supabase = "skip";
  } else {
    checks.supabase = input.supabaseConfigured ? "pass" : "fail";
  }

  const failed = Object.values(checks).includes("fail");
  const status: HealthStatus = failed
    ? input.service === "website"
      ? "degraded"
      : "unconfigured"
    : "ok";

  return {
    ok: status === "ok",
    status,
    service: input.service,
    env,
    checks,
    ts: new Date().toISOString(),
  };
}

export function healthHttpStatus(payload: HealthPayload): number {
  if (payload.status === "ok") return 200;
  if (payload.status === "degraded") return 200;
  return 503;
}
