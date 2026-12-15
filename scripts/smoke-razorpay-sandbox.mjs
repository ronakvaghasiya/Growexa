#!/usr/bin/env node
/**
 * Razorpay sandbox readiness smoke — fail-closed without test keys.
 *
 * Checks presence of RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET only.
 * Does NOT flip billingLive / GROWEXA_PAYMENTS_LIVE / RAZORPAY_MODE=live.
 * Does NOT print key values or create charges.
 *
 * Exit codes:
 *   0 — keys present + optional Orders API ping (sandbox) ok
 *   2 — BLOCKED (keys missing or live-mode flip requested)
 *
 * Usage:
 *   pnpm smoke:razorpay-sandbox
 */
function present(name) {
  const v = process.env[name];
  return typeof v === "string" && v.trim().length > 0;
}

function maskedLen(name) {
  const v = process.env[name]?.trim() ?? "";
  return v.length;
}

const paymentsLive =
  /^(1|true|yes|on)$/i.test(String(process.env.GROWEXA_PAYMENTS_LIVE ?? "")) ||
  /^(1|true|yes|on)$/i.test(String(process.env.BILLING_LIVE ?? ""));
const mode = String(process.env.RAZORPAY_MODE ?? "sandbox").trim().toLowerCase();

if (paymentsLive || mode === "live") {
  console.error(
    "BLOCKED: razorpay sandbox smoke — live payments flags/mode set; refuse live path.",
  );
  console.error("Keep GROWEXA_PAYMENTS_LIVE/BILLING_LIVE off and RAZORPAY_MODE=sandbox.");
  process.exit(2);
}

const hasId = present("RAZORPAY_KEY_ID");
const hasSecret = present("RAZORPAY_KEY_SECRET");

if (!hasId || !hasSecret) {
  console.error("BLOCKED: razorpay sandbox smoke — test keys absent.");
  console.error(
    `RAZORPAY_KEY_ID=${hasId ? `SET(len=${maskedLen("RAZORPAY_KEY_ID")})` : "ABSENT"}`,
  );
  console.error(
    `RAZORPAY_KEY_SECRET=${hasSecret ? `SET(len=${maskedLen("RAZORPAY_KEY_SECRET")})` : "ABSENT"}`,
  );
  console.error("See docs/PROVIDER_APPROVALS.md — do not invent keys or flip billingLive.");
  process.exit(2);
}

const keyId = process.env.RAZORPAY_KEY_ID.trim();
const keySecret = process.env.RAZORPAY_KEY_SECRET.trim();

// Lightweight authenticated ping — list orders with count=1 (no create/charge).
const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
const res = await fetch("https://api.razorpay.com/v1/orders?count=1", {
  method: "GET",
  headers: {
    Authorization: `Basic ${auth}`,
    Accept: "application/json",
  },
});

if (!res.ok) {
  const body = await res.text().catch(() => "");
  console.error(
    `FAIL: razorpay sandbox Orders API ${res.status} (body redacted, len=${body.length})`,
  );
  process.exit(1);
}

console.log(
  `PASS: razorpay sandbox keys present (id_len=${keyId.length}) + Orders API reachable`,
);
console.log("razorpay sandbox smoke ok — billingLive remains off");
process.exit(0);
