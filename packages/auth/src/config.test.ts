import assert from "node:assert/strict";
import { test } from "node:test";
import { isSupabaseConfigured, requireSupabasePublic } from "./config.ts";

test("isSupabaseConfigured requires both url and anon key", () => {
  assert.equal(isSupabaseConfigured(undefined), false);
  assert.equal(isSupabaseConfigured({ url: "https://example.supabase.co" }), false);
  assert.equal(isSupabaseConfigured({ anonKey: "anon" }), false);
  assert.equal(
    isSupabaseConfigured({ url: "https://example.supabase.co", anonKey: "anon" }),
    true,
  );
});

test("requireSupabasePublic throws when missing", () => {
  assert.throws(() => requireSupabasePublic({}), /not configured/);
  assert.deepEqual(requireSupabasePublic({ url: "https://x.supabase.co", anonKey: "k" }), {
    url: "https://x.supabase.co",
    anonKey: "k",
  });
});
