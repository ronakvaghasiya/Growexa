/** Coupon field validation mirroring billing_coupons constraints. */

export type CouponUpsertInput = {
  id?: string;
  code: string;
  discountType: string;
  percentOff?: string;
  amountOffPaise?: string;
  currency?: string;
  maxRedemptions?: string;
  startsAt?: string;
  endsAt?: string;
  allowStacking?: boolean;
  active?: boolean;
  notes?: string;
};

export type CouponUpsertValue = {
  id: string | null;
  code: string;
  discountType: "percent" | "fixed";
  percentOff: number | null;
  amountOffPaise: number | null;
  currency: string;
  maxRedemptions: number | null;
  startsAt: string | null;
  endsAt: string | null;
  allowStacking: boolean;
  active: boolean;
  notes: string;
};

export function validateCouponUpsert(
  input: CouponUpsertInput,
): { ok: true; value: CouponUpsertValue } | { ok: false; error: string } {
  const code = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{1,31}$/.test(code)) return { ok: false, error: "invalid_code" };

  const discountType = input.discountType.trim();
  if (discountType !== "percent" && discountType !== "fixed") {
    return { ok: false, error: "invalid_discount_type" };
  }

  let percentOff: number | null = null;
  let amountOffPaise: number | null = null;

  if (discountType === "percent") {
    const n = Number(input.percentOff);
    if (!Number.isFinite(n) || n <= 0 || n > 100) return { ok: false, error: "invalid_percent" };
    percentOff = n;
  } else {
    const n = Number(input.amountOffPaise);
    if (!Number.isInteger(n) || n <= 0) return { ok: false, error: "invalid_amount" };
    amountOffPaise = n;
  }

  const currency = (input.currency?.trim() || "INR").toUpperCase();
  if (currency.length !== 3) return { ok: false, error: "invalid_currency" };

  let maxRedemptions: number | null = null;
  if (input.maxRedemptions?.trim()) {
    const n = Number(input.maxRedemptions);
    if (!Number.isInteger(n) || n <= 0) return { ok: false, error: "invalid_max_redemptions" };
    maxRedemptions = n;
  }

  const startsAt = input.startsAt?.trim() || null;
  const endsAt = input.endsAt?.trim() || null;
  if (startsAt && endsAt && new Date(startsAt) >= new Date(endsAt)) {
    return { ok: false, error: "invalid_window" };
  }

  const notes = (input.notes ?? "").replace(/<[^>]*>/g, "").trim().slice(0, 500);

  return {
    ok: true,
    value: {
      id: input.id?.trim() || null,
      code,
      discountType,
      percentOff,
      amountOffPaise,
      currency,
      maxRedemptions,
      startsAt,
      endsAt,
      allowStacking: Boolean(input.allowStacking),
      active: input.active !== false,
      notes,
    },
  };
}
