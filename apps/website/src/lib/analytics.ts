/**
 * Marketing analytics — fail-closed without public keys.
 * No network calls / scripts unless a supported provider is configured.
 */

export type AnalyticsProvider = "plausible" | "none";

export type AnalyticsConfig =
  | { provider: "none" }
  | { provider: "plausible"; domain: string; scriptSrc: string };

const PLAUSIBLE_SCRIPT = "https://plausible.io/js/script.js";

/** Resolve client analytics from public env. Empty/missing → no-op. */
export function resolveAnalyticsConfig(
  source: Record<string, string | undefined> = process.env as Record<
    string,
    string | undefined
  >,
): AnalyticsConfig {
  const domain = source.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim();
  if (domain) {
    return {
      provider: "plausible",
      domain,
      scriptSrc: source.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_SRC?.trim() || PLAUSIBLE_SCRIPT,
    };
  }
  return { provider: "none" };
}

/** CSP helpers for build-time next.config — only when analytics enabled. */
export function analyticsCspExtras(config: AnalyticsConfig): {
  scriptSrcExtra: string[];
  connectSrcExtra: string[];
} {
  if (config.provider === "plausible") {
    let origin = "https://plausible.io";
    try {
      origin = new URL(config.scriptSrc).origin;
    } catch {
      /* keep default */
    }
    return {
      scriptSrcExtra: [origin],
      connectSrcExtra: [origin],
    };
  }
  return { scriptSrcExtra: [], connectSrcExtra: [] };
}
