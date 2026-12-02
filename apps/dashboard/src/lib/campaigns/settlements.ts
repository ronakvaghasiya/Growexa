/**
 * Provider-backed settlements — no internal escrow; fail-closed without provider.
 */

export type SettlementDraftInput = {
  campaignId: string;
  amountMinor: number;
  idempotencyKey: string;
  beneficiaryVerified: boolean;
};

export function validateSettlementDraft(input: SettlementDraftInput):
  | {
      ok: true;
      value: {
        campaignId: string;
        amountMinor: number;
        idempotencyKey: string;
        currency: "INR";
      };
    }
  | { ok: false; error: string } {
  if (typeof input.campaignId !== "string" || !input.campaignId) {
    return { ok: false, error: "invalid_campaign" };
  }
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    return { ok: false, error: "invalid_amount" };
  }
  if (
    typeof input.idempotencyKey !== "string" ||
    input.idempotencyKey.length < 8 ||
    input.idempotencyKey.length > 128
  ) {
    return { ok: false, error: "invalid_idempotency_key" };
  }
  if (!input.beneficiaryVerified) {
    return { ok: false, error: "beneficiary_unverified" };
  }
  return {
    ok: true,
    value: {
      campaignId: input.campaignId,
      amountMinor: input.amountMinor,
      idempotencyKey: input.idempotencyKey,
      currency: "INR",
    },
  };
}

export function isDuplicateSettlement(
  existing: Array<{ organizationId: string; idempotencyKey: string }>,
  draft: { organizationId: string; idempotencyKey: string },
): boolean {
  return existing.some(
    (row) =>
      row.organizationId === draft.organizationId &&
      row.idempotencyKey === draft.idempotencyKey,
  );
}

/** Internal escrow is explicitly disallowed. */
export function allowsInternalEscrow(): boolean {
  return false;
}
