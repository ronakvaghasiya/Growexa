import assert from "node:assert/strict";
import { test } from "node:test";
import { analyticsCspExtras, resolveAnalyticsConfig } from "./analytics";

test("analytics stays none without keys", () => {
  const cfg = resolveAnalyticsConfig({});
  assert.equal(cfg.provider, "none");
  assert.deepEqual(analyticsCspExtras(cfg), {
    scriptSrcExtra: [],
    connectSrcExtra: [],
  });
});

test("plausible enables only when domain set", () => {
  const cfg = resolveAnalyticsConfig({
    NEXT_PUBLIC_PLAUSIBLE_DOMAIN: "growexa.example",
  });
  assert.equal(cfg.provider, "plausible");
  if (cfg.provider !== "plausible") throw new Error("expected plausible");
  assert.equal(cfg.domain, "growexa.example");
  const csp = analyticsCspExtras(cfg);
  assert.ok(csp.scriptSrcExtra.includes("https://plausible.io"));
  assert.ok(csp.connectSrcExtra.includes("https://plausible.io"));
});
