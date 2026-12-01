import type { NextConfig } from "next";
import { nextSecurityHeaderEntries } from "@growexa/security/headers";

const securityHeaders = nextSecurityHeaderEntries({
  app: "website",
  connectSrcExtra: ["https://*.supabase.co"].filter(Boolean),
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
