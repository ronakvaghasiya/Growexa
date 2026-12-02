import { isGa4LiveAllowed, type AnalyticsEnv } from "./gates";
import type { MetricValue } from "./types";

export type Ga4ReportRequest = {
  organizationId: string;
  propertyId: string;
  startDate: string;
  endDate: string;
  /** Cursor for pagination */
  pageToken?: string;
};

export type Ga4ReportPage = {
  metrics: MetricValue[];
  nextPageToken: string | null;
  sourceTimestamp: string;
  quotaRemaining: number | null;
};

export type Ga4Transport = (req: Ga4ReportRequest) => Promise<Ga4ReportPage>;

/**
 * Read-only GA4 adapter — fail-closed without credentials + live flag.
 * Callers inject transport for mocked tests; live HTTP is never invented here.
 */
export async function fetchGa4Report(
  req: Ga4ReportRequest,
  env: AnalyticsEnv = process.env,
  transport?: Ga4Transport,
): Promise<{ ok: true; page: Ga4ReportPage } | { ok: false; error: string }> {
  if (!isGa4LiveAllowed(env)) {
    return { ok: false, error: "ga4_gated" };
  }
  const configuredProperty = env.GA4_PROPERTY_ID?.trim();
  if (!configuredProperty || configuredProperty !== req.propertyId) {
    return { ok: false, error: "ga4_property_mismatch" };
  }
  if (!transport) {
    return { ok: false, error: "ga4_transport_missing" };
  }
  try {
    const page = await transport(req);
    return { ok: true, page };
  } catch (err) {
    const message = err instanceof Error ? err.message : "ga4_transport_failed";
    return { ok: false, error: message };
  }
}

/** Bounded retry helper for transient quota/5xx — max 2 retries. */
export async function withBoundedRetries<T>(
  fn: () => Promise<T>,
  opts: { maxAttempts?: number; isRetryable: (err: unknown) => boolean } = {
    isRetryable: () => false,
  },
): Promise<T> {
  const max = opts.maxAttempts ?? 3;
  let last: unknown;
  for (let attempt = 1; attempt <= max; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      if (attempt >= max || !opts.isRetryable(err)) throw err;
    }
  }
  throw last;
}
