import assert from "node:assert/strict";
import test from "node:test";
import { buildHealthPayload, healthHttpStatus } from "./health";

test("website health is ok without supabase", () => {
  const payload = buildHealthPayload({ service: "website", env: "test" });
  assert.equal(payload.ok, true);
  assert.equal(payload.status, "ok");
  assert.equal(payload.checks.supabase, "skip");
  assert.equal(healthHttpStatus(payload), 200);
});

test("dashboard unconfigured when supabase missing", () => {
  const payload = buildHealthPayload({
    service: "dashboard",
    env: "test",
    supabaseConfigured: false,
  });
  assert.equal(payload.ok, false);
  assert.equal(payload.status, "unconfigured");
  assert.equal(healthHttpStatus(payload), 503);
});

test("dashboard ok when supabase ready", () => {
  const payload = buildHealthPayload({
    service: "dashboard",
    env: "staging",
    supabaseConfigured: true,
  });
  assert.equal(payload.ok, true);
  assert.equal(healthHttpStatus(payload), 200);
});
