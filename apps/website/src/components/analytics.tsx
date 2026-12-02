import Script from "next/script";
import { resolveAnalyticsConfig } from "../lib/analytics";

/** Injects third-party analytics only when public env is configured. */
export function Analytics() {
  const config = resolveAnalyticsConfig();
  if (config.provider === "none") return null;

  if (config.provider === "plausible") {
    return (
      <Script
        defer
        data-domain={config.domain}
        src={config.scriptSrc}
        strategy="afterInteractive"
      />
    );
  }

  return null;
}
