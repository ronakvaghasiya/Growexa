import type { NextConfig } from "next";
import { nextSecurityHeaderEntries } from "@growexa/security/headers";

function supabaseOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return "";
  try {
    return new URL(raw).origin;
  } catch {
    return "";
  }
}

const supabaseHost = supabaseOrigin();

const securityHeaders = nextSecurityHeaderEntries({
  app: "dashboard",
  // CSP with per-request nonce is set in middleware (Batch O).
  omitCsp: true,
  connectSrcExtra: [supabaseHost, "https://*.supabase.co", "wss://*.supabase.co"].filter(Boolean),
  imgSrcExtra: ["https://*.fbcdn.net", "https://*.cdninstagram.com"],
});

const nextConfig: NextConfig = {
  transpilePackages: ["@growexa/ui", "@growexa/env", "@growexa/auth", "@growexa/security"],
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
