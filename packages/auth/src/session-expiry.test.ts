import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveAuthGate } from "./gate.ts";

/** Treat missing/null user as expired or cleared session — fail closed. */
test("cleared or expired session is unauthorized", () => {
  const r = resolveAuthGate({
    configured: true,
    user: null,
    requestPath: "/app/settings",
  });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.path, "/login");
    assert.equal(r.next, "/app/settings");
  }
});

test("unconfigured auth never invents a session", () => {
  const r = resolveAuthGate({
    configured: false,
    user: { id: "stale", email_confirmed_at: "2020-01-01" },
    requestPath: "/app",
  });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.error, "supabase_unconfigured");
});
