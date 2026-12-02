import { isMetaInsightsLiveAllowed, type AnalyticsEnv } from "./gates";
import type { MetricValue } from "./types";

export type MetaInsightsRequest = {
  organizationId: string;
  accountId: string;
  metrics: string[];
  since: string;
  until: string;
};

/** Supported Graph insights metric names for professional accounts — others labeled unavailable. */
export const META_SUPPORTED_METRICS = new Set([
  "impressions",
  "reach",
  "profile_views",
  "follower_count",
  "email_contacts",
  "get_directions_clicks",
  "phone_call_clicks",
  "text_message_clicks",
  "website_clicks",
]);

export type MetaInsightsResult = {
  metrics: MetricValue[];
  unsupported: string[];
  sourceTimestamp: string;
};

export type MetaInsightsTransport = (req: MetaInsightsRequest) => Promise<MetaInsightsResult>;

export function partitionMetaMetrics(requested: string[]): {
  supported: string[];
  unsupported: string[];
} {
  const supported: string[] = [];
  const unsupported: string[] = [];
  for (const m of requested) {
    if (META_SUPPORTED_METRICS.has(m)) supported.push(m);
    else unsupported.push(m);
  }
  return { supported, unsupported };
}

/**
 * Retrieve supported insights — fail-closed without Meta credentials + review/live flag.
 * Tokens must never be logged by callers.
 */
export async function fetchMetaInsights(
  req: MetaInsightsRequest,
  env: AnalyticsEnv = process.env,
  transport?: MetaInsightsTransport,
): Promise<{ ok: true; result: MetaInsightsResult } | { ok: false; error: string }> {
  if (!isMetaInsightsLiveAllowed(env)) {
    return { ok: false, error: "meta_insights_gated" };
  }
  if (!transport) {
    return { ok: false, error: "meta_transport_missing" };
  }

  const { supported, unsupported } = partitionMetaMetrics(req.metrics);
  const gatedUnsupported: MetricValue[] = unsupported.map((key) => ({
    key,
    value: null,
    unit: "count",
    provenance: "unavailable",
    source: "meta_insights",
    asOf: null,
  }));

  try {
    const result = await transport({ ...req, metrics: supported });
    return {
      ok: true,
      result: {
        metrics: [...result.metrics, ...gatedUnsupported],
        unsupported,
        sourceTimestamp: result.sourceTimestamp,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "meta_transport_failed";
    return { ok: false, error: message };
  }
}
