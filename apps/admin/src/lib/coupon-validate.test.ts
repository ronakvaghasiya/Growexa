import assert from "node:assert/strict";
import { test } from "node:test";
import { validateCouponUpsert } from "./coupon-validate";

test("percent coupon requires 0 < percent <= 100", () => {
  assert.equal(
    validateCouponUpsert({ code: "SAVE10", discountType: "percent", percentOff: "0" }).ok,
    false,
  );
  const ok = validateCouponUpsert({
    code: "save10",
    discountType: "percent",
    percentOff: "10",
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.code, "SAVE10");
    assert.equal(ok.value.percentOff, 10);
    assert.equal(ok.value.amountOffPaise, null);
  }
});

test("fixed coupon rejects stacking window inversions", () => {
  assert.equal(
    validateCouponUpsert({
      code: "FLAT100",
      discountType: "fixed",
      amountOffPaise: "10000",
      startsAt: "2026-12-20T00:00",
      endsAt: "2026-12-10T00:00",
    }).ok,
    false,
  );
});

test("invalid code rejected", () => {
  assert.equal(
    validateCouponUpsert({ code: "bad code!", discountType: "percent", percentOff: "5" }).ok,
    false,
  );
});
