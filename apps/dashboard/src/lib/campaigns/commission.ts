/**
 * Snapshot applicable commission — minor-unit floor rounding; no retroactive rewrite.
 */

export type CommissionRule = {
  id: string;
  version: number;
  feeBps: number;
  active: boolean;
};

export function calculateCommission(input: {
  baseAmountMinor: number;
  feeBps: number;
}): { ok: true; feeMinor: number; currency: "INR" } | { ok: false; error: string } {
  if (!Number.isInteger(input.baseAmountMinor) || input.baseAmountMinor < 0) {
    return { ok: false, error: "invalid_base_amount" };
  }
  if (!Number.isInteger(input.feeBps) || input.feeBps < 0 || input.feeBps > 5000) {
    return { ok: false, error: "invalid_fee_bps" };
  }
  const feeMinor = Math.floor((input.baseAmountMinor * input.feeBps) / 10_000);
  return { ok: true, feeMinor, currency: "INR" };
}

export function snapshotCommission(input: {
  rule: CommissionRule | null;
  baseAmountMinor: number;
}):
  | {
      ok: true;
      value: {
        ruleId: string;
        ruleVersion: number;
        feeBps: number;
        baseAmountMinor: number;
        feeMinor: number;
        currency: "INR";
      };
    }
  | { ok: false; error: string } {
  if (!input.rule || !input.rule.active) return { ok: false, error: "no_active_rule" };
  const calc = calculateCommission({
    baseAmountMinor: input.baseAmountMinor,
    feeBps: input.rule.feeBps,
  });
  if (!calc.ok) return calc;
  return {
    ok: true,
    value: {
      ruleId: input.rule.id,
      ruleVersion: input.rule.version,
      feeBps: input.rule.feeBps,
      baseAmountMinor: input.baseAmountMinor,
      feeMinor: calc.feeMinor,
      currency: "INR",
    },
  };
}

/** Snapshots are immutable — never rewrite after create. */
export function canRewriteCommissionSnapshot(): boolean {
  return false;
}
