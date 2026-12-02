import assert from "node:assert/strict";
import test from "node:test";
import {
  createConsoleAlertSink,
  createExternalAlertSink,
  createNoopAlertSink,
  dispatchAlert,
} from "./alerts";

test("noop sink never delivers", async () => {
  const r = await createNoopAlertSink().emit({
    source: "jobs",
    severity: "error",
    message: "job_failed",
  });
  assert.equal(r.delivered, false);
  assert.equal(r.reason, "noop_sink");
});

test("external sink fail-closed without DSN", async () => {
  const r = await createExternalAlertSink(undefined).emit({
    source: "uptime",
    severity: "critical",
    message: "down",
    context: { api_key: "should-not-leak" },
  });
  assert.equal(r.delivered, false);
  assert.equal(r.reason, "missing_dsn");
});

test("dispatch redacts context and console can deliver", async () => {
  const logs: string[] = [];
  const original = console.info;
  console.info = (...args: unknown[]) => {
    logs.push(args.map(String).join(" "));
  };
  try {
    const result = await dispatchAlert([createConsoleAlertSink(), createNoopAlertSink()], {
      source: "billing",
      severity: "warning",
      message: "webhook_retry",
      context: { razorpay_key: "rzp_test_x", org: "org-1" },
    });
    assert.equal(result.delivered, true);
    assert.ok(logs.some((l) => l.includes("[growexa-alert]")));
    assert.ok(logs.every((l) => !l.includes("rzp_test_x")));
    assert.ok(logs.some((l) => l.includes("[REDACTED]")));
  } finally {
    console.info = original;
  }
});
