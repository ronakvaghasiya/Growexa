import type { NextConfig } from "next";
import { nextSecurityHeaderEntries } from "@growexa/security/headers";
import { analyticsCspExtras, resolveAnalyticsConfig } from "./src/lib/analytics";

const analytics = resolveAnalyticsConfig(process.env as Record<string, string | undefined>);
const analyticsCsp = analyticsCspExtras(analytics);

const securityHeaders = nextSecurityHeaderEntries({
  app: "website",
  connectSrcExtra: ["https://*.supabase.co", ...analyticsCsp.connectSrcExtra].filter(Boolean),
  scriptSrcExtra: analyticsCsp.scriptSrcExtra,
});

const nextConfig: NextConfig = {
  transpilePackages: ["@growexa/ui", "@growexa/env", "@growexa/security"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
