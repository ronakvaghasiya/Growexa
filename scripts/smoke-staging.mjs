#!/usr/bin/env node
/**
 * Staging smoke — fail-closed when no staging host is configured.
 *
 * Accepted env (first non-empty wins):
 *   SMOKE_STAGING_URL | STAGING_URL | STAGING_BASE_URL | SMOKE_BASE_URL
 *
 * Never invents hosts. Does not print secret values.
 * Non-destructive GETs only (no payments, messaging, or auth bypass).
 *
 * Exit codes:
 *   0 — smoke ok
 *   1 — smoke failed against configured host
 *   2 — BLOCKED (no staging URL configured)
 *
 * Usage:
 *   pnpm smoke:staging
 *   SMOKE_STAGING_URL=https://staging.example.com pnpm smoke:staging
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const candidates = [
  process.env.SMOKE_STAGING_URL,
  process.env.STAGING_URL,
  process.env.STAGING_BASE_URL,
  process.env.SMOKE_BASE_URL,
];

const base = candidates.map((v) => (typeof v === "string" ? v.trim() : "")).find((v) => v.length > 0);

if (!base) {
  console.error("BLOCKED: staging smoke — no staging URL in env.");
  console.error(
    "Set one of: SMOKE_STAGING_URL | STAGING_URL | STAGING_BASE_URL | SMOKE_BASE_URL",
  );
  console.error("See docs/STAGING_SMOKE.md. Refusing to invent a host.");
  process.exit(2);
}

let parsed;
try {
  parsed = new URL(base);
} catch {
  console.error("BLOCKED: staging smoke — staging URL is not a valid absolute URL.");
  process.exit(2);
}

if (!/^https?:$/i.test(parsed.protocol)) {
  console.error("BLOCKED: staging smoke — staging URL must be http(s).");
  process.exit(2);
}

console.log(`staging smoke target host=${parsed.host} (path/query omitted)`);

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const smokeCheck = path.join(scriptDir, "smoke-check.mjs");
const result = spawnSync(process.execPath, [smokeCheck], {
  env: { ...process.env, SMOKE_BASE_URL: base },
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

const code = result.status ?? 1;
if (code === 0) {
  assert.ok(true);
  console.log("staging smoke ok");
}
process.exit(code);
