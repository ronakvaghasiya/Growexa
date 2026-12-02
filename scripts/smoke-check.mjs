#!/usr/bin/env node
/**
 * Non-destructive smoke against a deployed base URL.
 * Usage: SMOKE_BASE_URL=https://staging.example.com node scripts/smoke-check.mjs
 * Never performs payments or messaging.
 */
import assert from "node:assert/strict";

const base = process.env.SMOKE_BASE_URL;
if (!base) {
  console.error("SMOKE_BASE_URL required — refusing to invent a production host.");
  process.exit(2);
}

const routes = ["/", "/pricing", "/contact", "/api/health"];
const results = [];

for (const route of routes) {
  const url = new URL(route, base).toString();
  try {
    const res = await fetch(url, { redirect: "follow" });
    const ok = res.ok;
    results.push({ route, status: res.status, ok });
    if (route === "/api/health") {
      const body = await res.json();
      assert.equal(body.service, "website");
      assert.doesNotMatch(JSON.stringify(body), /service_role|password|secret/i);
    }
  } catch (error) {
    results.push({
      route,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

for (const r of results) {
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.route}  ${r.status ?? ""} ${r.error ?? ""}`.trim());
}

if (results.some((r) => !r.ok)) process.exit(1);
console.log("smoke ok");
