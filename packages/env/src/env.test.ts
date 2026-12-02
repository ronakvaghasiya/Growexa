import assert from "node:assert/strict";
import { test } from "node:test";
import { websiteClientEnv, websiteServerEnv } from "./website.ts";
import { dashboardServerEnv } from "./dashboard.ts";

test("website client env accepts valid public config", () => {
  const env = websiteClientEnv({
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_APP_NAME: "Growexa",
  });
  assert.equal(env.NEXT_PUBLIC_APP_URL, "http://localhost:3000");
  assert.equal(env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN, undefined);
});

test("website client env accepts optional plausible domain", () => {
  const env = websiteClientEnv({
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_PLAUSIBLE_DOMAIN: "growexa.example",
  });
  assert.equal(env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN, "growexa.example");
});

test("website client env fails safely on missing URL", () => {
  assert.throws(() => websiteClientEnv({ NEXT_PUBLIC_APP_NAME: "Growexa" }), /Invalid environment/);
});

test("website server env resolves mode", () => {
  const env = websiteServerEnv({
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    GROWEXA_ENV: "staging",
  });
  assert.equal(env.mode, "staging");
});

test("dashboard server keeps optional secrets off required path", () => {
  const env = dashboardServerEnv({
    NEXT_PUBLIC_APP_URL: "http://localhost:3001",
  });
  assert.equal(env.SUPABASE_SERVICE_ROLE_KEY, undefined);
});
