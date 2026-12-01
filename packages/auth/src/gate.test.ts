import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveAuthGate } from "./gate.ts";

test("fail closed when supabase unconfigured", () => {
  const r = resolveAuthGate({
    configured: false,
    user: { id: "u1", email_confirmed_at: "2026-01-01" },
    requestPath: "/app",
  });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.path, "/login");
    assert.equal(r.error, "supabase_unconfigured");
    assert.equal(r.next, "/app");
  }
});

test("unauthenticated redirects to login with next", () => {
  const r = resolveAuthGate({
    configured: true,
    user: null,
    requestPath: "/app/leads",
  });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.path, "/login");
    assert.equal(r.next, "/app/leads");
  }
});

test("unverified email cannot access gated features", () => {
  const r = resolveAuthGate({
    configured: true,
    user: { id: "u1", email_confirmed_at: null },
    requireEmailVerified: true,
  });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.path, "/verify-email");
});

test("incomplete onboarding redirects", () => {
  const r = resolveAuthGate({
    configured: true,
    user: { id: "u1", email_confirmed_at: "2026-01-01" },
    requireOnboarding: true,
    onboardingComplete: false,
  });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.path, "/onboarding");
});

test("verified + onboarded passes", () => {
  const r = resolveAuthGate({
    configured: true,
    user: { id: "u1", email_confirmed_at: "2026-01-01" },
    requireOnboarding: true,
    onboardingComplete: true,
  });
  assert.equal(r.ok, true);
});
