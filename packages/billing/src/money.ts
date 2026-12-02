import type { CurrencyCode, Money } from "./types";

export function money(amountMinor: number, currency: CurrencyCode = "INR"): Money {
  if (!Number.isInteger(amountMinor) || amountMinor < 0) {
    throw new Error("invalid_amount_minor");
  }
  return { amountMinor, currency };
}

export function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) throw new Error("currency_mismatch");
}

export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.amountMinor + b.amountMinor, a.currency);
}

/** Basis points of amount (e.g. 1800 = 18%). Rounds half-up. */
export function taxOn(amount: Money, rateBps: number): Money {
  if (!Number.isInteger(rateBps) || rateBps < 0 || rateBps > 100_00) {
    throw new Error("invalid_tax_rate_bps");
  }
  const tax = Math.floor((amount.amountMinor * rateBps + 5_000) / 10_000);
  return money(tax, amount.currency);
}

/** Simple day-based proration for upgrade previews (server-authoritative). */
export function prorateRemaining(input: {
  fullPeriodAmount: Money;
  periodStartMs: number;
  periodEndMs: number;
  nowMs: number;
}): Money {
  const { fullPeriodAmount, periodStartMs, periodEndMs, nowMs } = input;
  if (periodEndMs <= periodStartMs) throw new Error("invalid_period");
  if (nowMs >= periodEndMs) return money(0, fullPeriodAmount.currency);
  if (nowMs <= periodStartMs) return fullPeriodAmount;
  const total = periodEndMs - periodStartMs;
  const remaining = periodEndMs - nowMs;
  const prorated = Math.floor((fullPeriodAmount.amountMinor * remaining) / total);
  return money(Math.max(0, prorated), fullPeriodAmount.currency);
}

export function formatInrMinor(amountMinor: number): string {
  const rupees = Math.floor(amountMinor / 100);
  const paise = Math.abs(amountMinor % 100)
    .toString()
    .padStart(2, "0");
  return `₹${rupees}.${paise}`;
}
