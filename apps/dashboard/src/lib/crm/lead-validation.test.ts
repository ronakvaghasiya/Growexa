import assert from "node:assert/strict";
import test from "node:test";
import { validateLeadWrite } from "./lead-validation";

test("requires identity and validates email", () => {
  const missing = validateLeadWrite({});
  assert.equal(missing.ok, false);
  const badEmail = validateLeadWrite({ fullName: "Ada", email: "nope" });
  assert.equal(badEmail.ok, false);
  const ok = validateLeadWrite({
    fullName: "Ada",
    email: "ada@example.com",
    status: "new",
    consent: true,
  });
  assert.equal(ok.ok, true);
});
