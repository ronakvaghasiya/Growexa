export type SecurityHeaderApp = "website" | "dashboard" | "admin";

export type SecurityHeadersOptions = {
  app: SecurityHeaderApp;
  /** Extra script-src hosts (e.g. analytics) — keep empty for MVP. */
  scriptSrcExtra?: string[];
  /** Extra connect-src hosts (Supabase, Meta). */
  connectSrcExtra?: string[];
  /** Extra img-src hosts. */
  imgSrcExtra?: string[];
  /** Allow unsafe-inline styles for Tailwind/Next — required without nonce pipeline. */
  allowUnsafeInlineStyles?: boolean;
};

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

/**
 * Production-oriented CSP without broad unsafe-eval.
 * `unsafe-inline` for style is enabled by default for Next/Tailwind MVP;
 * script stays strict (self + optional extras).
 */
export function buildContentSecurityPolicy(opts: SecurityHeadersOptions): string {
  const allowStyleInline = opts.allowUnsafeInlineStyles !== false;
  const scriptSrc = unique(["'self'", ...(opts.scriptSrcExtra ?? [])]);
  const styleSrc = unique([
    "'self'",
    ...(allowStyleInline ? ["'unsafe-inline'"] : []),
  ]);
  const connectSrc = unique([
    "'self'",
    ...(opts.connectSrcExtra ?? []),
  ]);
  const imgSrc = unique(["'self'", "data:", "blob:", ...(opts.imgSrcExtra ?? [])]);
  const frameAncestors = opts.app === "website" ? ["'self'"] : ["'none'"];

  return [
    `default-src 'self'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors ${frameAncestors.join(" ")}`,
    `object-src 'none'`,
    `img-src ${imgSrc.join(" ")}`,
    `font-src 'self' data:`,
    `script-src ${scriptSrc.join(" ")}`,
    `style-src ${styleSrc.join(" ")}`,
    `connect-src ${connectSrc.join(" ")}`,
    `upgrade-insecure-requests`,
  ].join("; ");
}

export function buildSecurityHeaders(opts: SecurityHeadersOptions): Record<string, string> {
  return {
    "Content-Security-Policy": buildContentSecurityPolicy(opts),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": opts.app === "website" ? "SAMEORIGIN" : "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-DNS-Prefetch-Control": "off",
  };
}

/** Next.js `headers()` async config entries. */
export function nextSecurityHeaderEntries(opts: SecurityHeadersOptions): {
  key: string;
  value: string;
}[] {
  return Object.entries(buildSecurityHeaders(opts)).map(([key, value]) => ({ key, value }));
}
