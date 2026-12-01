import assert from "node:assert/strict";
import test from "node:test";
import { buildContentSecurityPolicy, buildSecurityHeaders, nextSecurityHeaderEntries } from "./headers";

test("CSP denies framing for dashboard; no unsafe-eval", () => {
  const csp = buildContentSecurityPolicy({
    app: "dashboard",
    connectSrcExtra: ["https://*.supabase.co"],
  });
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);
  const headers = buildSecurityHeaders({ app: "admin" });
  assert.equal(headers["X-Frame-Options"], "DENY");
  assert.ok(nextSecurityHeaderEntries({ app: "website" }).some((h) => h.key === "Content-Security-Policy"));
});
