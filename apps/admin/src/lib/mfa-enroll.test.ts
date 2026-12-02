import assert from "node:assert/strict";
import test from "node:test";
import {
  MFA_ENROLL_IDLE,
  sanitizeMfaErrorMessage,
  toClientEnrollState,
} from "./mfa-enroll";

test("toClientEnrollState maps qr + secret without inventing values", () => {
  const state = toClientEnrollState({
    id: "factor-1",
    totp: { qr_code: "data:image/svg+xml;utf8,<svg></svg>", secret: "ABCDEFGHIJKLMNOP" },
  });
  assert.equal(state.kind, "enrolled");
  if (state.kind !== "enrolled") return;
  assert.equal(state.factorId, "factor-1");
  assert.equal(state.qrCode.startsWith("data:"), true);
  assert.equal(state.secret, "ABCDEFGHIJKLMNOP");
});

test("toClientEnrollState errors when qr/secret missing", () => {
  const state = toClientEnrollState({ id: "factor-1", totp: { qr_code: "", secret: "" } });
  assert.equal(state.kind, "error");
});

test("sanitizeMfaErrorMessage strips secret-like payloads", () => {
  assert.equal(
    sanitizeMfaErrorMessage("otpauth://totp/Growexa?secret=ABCDEFGHIJKLMNOP"),
    "MFA step failed. Try again.",
  );
  assert.equal(sanitizeMfaErrorMessage("Invalid code"), "Invalid code");
  assert.equal(sanitizeMfaErrorMessage(null), "MFA step failed. Try again.");
});

test("idle constant is stable", () => {
  assert.equal(MFA_ENROLL_IDLE.kind, "idle");
});
