import assert from "node:assert/strict";
import test from "node:test";
import {
  attachCspHeader,
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  createCspNonce,
  nextSecurityHeaderEntries,
  prepareCspMiddlewareHeaders,
  readCspNonce,
} from "./headers";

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

test("nonce CSP includes nonce + strict-dynamic; omitCsp drops static CSP", () => {
  const nonce = createCspNonce();
  assert.ok(nonce.length > 8);
  const csp = buildContentSecurityPolicy({
    app: "dashboard",
    nonce,
  });
  assert.match(csp, new RegExp(`script-src[^;]*'nonce-${nonce.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}'`));
  assert.match(csp, /script-src[^;]*'strict-dynamic'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);

  const staticHeaders = buildSecurityHeaders({ app: "website", omitCsp: true });
  assert.equal(staticHeaders["Content-Security-Policy"], undefined);
  assert.ok(staticHeaders["X-Content-Type-Options"]);
  assert.ok(
    !nextSecurityHeaderEntries({ app: "website", omitCsp: true }).some(
      (h) => h.key === "Content-Security-Policy",
    ),
  );
});

test("prepareCspMiddlewareHeaders forwards x-nonce + CSP on request", () => {
  const incoming = new Headers({ accept: "text/html" });
  const { nonce, csp, requestHeaders } = prepareCspMiddlewareHeaders(incoming, {
    app: "admin",
    connectSrcExtra: ["https://*.supabase.co"],
    allowUnsafeEval: false,
  });
  assert.equal(requestHeaders.get("x-nonce"), nonce);
  assert.equal(requestHeaders.get("Content-Security-Policy"), csp);
  assert.match(csp, new RegExp(`'nonce-${nonce.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}'`));
  assert.doesNotMatch(csp, /unsafe-eval/);

  const out = new Headers();
  attachCspHeader(out, csp);
  assert.equal(out.get("Content-Security-Policy"), csp);
  assert.equal(readCspNonce(requestHeaders), nonce);
});

test("dev CSP may include unsafe-eval; production opt stays closed", () => {
  const withEval = buildContentSecurityPolicy({
    app: "website",
    nonce: "testdev",
    allowUnsafeEval: true,
  });
  assert.match(withEval, /script-src[^;]*'unsafe-eval'/);

  const prod = buildContentSecurityPolicy({
    app: "website",
    nonce: "testprod",
    allowUnsafeEval: false,
  });
  assert.doesNotMatch(prod, /unsafe-eval/);
});
