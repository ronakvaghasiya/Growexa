import assert from "node:assert/strict";
import test from "node:test";
import {
  addMoney,
  assertSameCurrency,
  formatInrMinor,
  money,
  prorateRemaining,
  taxOn,
} from "./money";

test("money rejects non-integer and negative minor units", () => {
  assert.throws(() => money(1.5), /invalid_amount_minor/);
  assert.throws(() => money(-1), /invalid_amount_minor/);
  assert.deepEqual(money(0), { amountMinor: 0, currency: "INR" });
});

test("addMoney and currency mismatch", () => {
  assert.deepEqual(addMoney(money(100), money(50)), money(150));
  // CurrencyCode is INR-only today; force a divergent value to exercise the guard.
  const foreign = { amountMinor: 1, currency: "USD" } as unknown as ReturnType<typeof money>;
  assert.throws(() => assertSameCurrency(money(1), foreign), /currency_mismatch/);
  assert.throws(() => addMoney(money(1), foreign), /currency_mismatch/);
});

test("taxOn uses half-up basis points", () => {
  assert.deepEqual(taxOn(money(10_000), 1800), money(1800));
  assert.throws(() => taxOn(money(100), -1), /invalid_tax_rate_bps/);
  assert.throws(() => taxOn(money(100), 10_001), /invalid_tax_rate_bps/);
});

test("prorateRemaining is deterministic for fixed clocks", () => {
  const start = Date.UTC(2026, 0, 1);
  const end = Date.UTC(2026, 0, 31);
  const mid = Date.UTC(2026, 0, 16);
  const half = prorateRemaining({
    fullPeriodAmount: money(30_000),
    periodStartMs: start,
    periodEndMs: end,
    nowMs: mid,
  });
  assert.equal(half.amountMinor, Math.floor((30_000 * (end - mid)) / (end - start)));
  assert.deepEqual(
    prorateRemaining({
      fullPeriodAmount: money(30_000),
      periodStartMs: start,
      periodEndMs: end,
      nowMs: end,
    }),
    money(0),
  );
  assert.throws(
    () =>
      prorateRemaining({
        fullPeriodAmount: money(100),
        periodStartMs: end,
        periodEndMs: start,
        nowMs: mid,
      }),
    /invalid_period/,
  );
});

test("formatInrMinor formats paise", () => {
  assert.equal(formatInrMinor(99_900), "₹999.00");
  assert.equal(formatInrMinor(101), "₹1.01");
});
