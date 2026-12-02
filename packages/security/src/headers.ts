export type SecurityHeaderApp = "website" | "dashboard" | "admin";

export type SecurityHeadersOptions = {
  app: SecurityHeaderApp;
  /** Per-request CSP nonce — enables Next App Router flight/inline scripts. */
  nonce?: string;
  /** Extra script-src hosts (e.g. analytics) — ignored by browsers that honor strict-dynamic. */
  scriptSrcExtra?: string[];
  /** Extra connect-src hosts (Supabase, Meta). */
  connectSrcExtra?: string[];
  /** Extra img-src hosts. */
  imgSrcExtra?: string[];
  /** Allow unsafe-inline styles for Tailwind/Next — required without style nonce pipeline. */
  allowUnsafeInlineStyles?: boolean;
  /**
   * When true, omit Content-Security-Policy from static next.config headers.
   * Use with middleware nonce CSP so production does not emit a duplicate static CSP.
   */
  omitCsp?: boolean;
  /**
   * Dev-only: Next.js webpack HMR / flight eval needs script-src 'unsafe-eval'.
   * Never enable in production builds.
   */
  allowUnsafeEval?: boolean;
};

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

/** Cryptographically random base64 nonce for CSP + Next Script props. */
export function createCspNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

/**
 * Production-oriented CSP without broad unsafe-eval.
 * With `nonce`: script-src includes `'nonce-…'` + `'strict-dynamic'` (Next.js documented pattern).
 * Styles keep `unsafe-inline` for Tailwind/Next until a style-nonce pipeline exists.
 */
export function buildContentSecurityPolicy(opts: SecurityHeadersOptions): string {
  const allowStyleInline = opts.allowUnsafeInlineStyles !== false;
  const scriptSrc = unique([
    "'self'",
    ...(opts.nonce ? [`'nonce-${opts.nonce}'`, "'strict-dynamic'"] : []),
    ...(opts.allowUnsafeEval ? ["'unsafe-eval'"] : []),
    ...(opts.scriptSrcExtra ?? []),
  ]);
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
  const headers: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": opts.app === "website" ? "SAMEORIGIN" : "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-DNS-Prefetch-Control": "off",
  };
  if (!opts.omitCsp) {
    headers["Content-Security-Policy"] = buildContentSecurityPolicy(opts);
  }
  return headers;
}

/** Next.js `headers()` async config entries. Prefer omitCsp + middleware nonce CSP. */
export function nextSecurityHeaderEntries(opts: SecurityHeadersOptions): {
  key: string;
  value: string;
}[] {
  return Object.entries(buildSecurityHeaders(opts)).map(([key, value]) => ({ key, value }));
}

/** Prepare per-request CSP headers for middleware (request + response). */
export function prepareCspMiddlewareHeaders(
  requestHeaders: Headers,
  opts: SecurityHeadersOptions,
): { nonce: string; csp: string; requestHeaders: Headers } {
  const nonce = opts.nonce ?? createCspNonce();
  const allowUnsafeEval =
    opts.allowUnsafeEval ?? process.env.NODE_ENV !== "production";
  const csp = buildContentSecurityPolicy({ ...opts, nonce, allowUnsafeEval });
  const nextRequestHeaders = new Headers(requestHeaders);
  nextRequestHeaders.set("x-nonce", nonce);
  // Next extracts nonce from the request CSP header during RSC render.
  nextRequestHeaders.set("Content-Security-Policy", csp);
  return { nonce, csp, requestHeaders: nextRequestHeaders };
}

/** Attach CSP to a mutable response header bag (NextResponse.headers). */
export function attachCspHeader(headers: { set(name: string, value: string): void }, csp: string): void {
  headers.set("Content-Security-Policy", csp);
}

/** Read middleware-forwarded nonce from Next `headers()`. */
export function readCspNonce(headerBag: { get(name: string): string | null }): string | undefined {
  return headerBag.get("x-nonce") ?? undefined;
}
