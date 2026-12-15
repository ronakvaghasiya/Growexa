/** Manual AI credit grant validation — ledger top-ups only, never payment success. */

export type AiCreditGrantInput = {
  organizationId: string;
  amount: string;
  note?: string;
};

export type AiCreditGrantValue = {
  organizationId: string;
  amount: number;
  note: string;
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function stripTags(raw: string): string {
  return raw.replace(/<[^>]*>/g, "").trim();
}

/** Caps match Studio pilot grant ceiling; admin may go higher but stay bounded. */
export const AI_CREDIT_GRANT_MAX = 50_000;

export function validateAiCreditGrant(
  input: AiCreditGrantInput,
): { ok: true; value: AiCreditGrantValue } | { ok: false; error: string } {
  const organizationId = stripTags(input.organizationId);
  const note = stripTags(input.note ?? "").slice(0, 160);
  const amount = Number(input.amount);

  if (!UUID_RE.test(organizationId)) return { ok: false, error: "invalid_organization_id" };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: "invalid_amount" };
  if (amount > AI_CREDIT_GRANT_MAX) return { ok: false, error: "amount_too_large" };

  return {
    ok: true,
    value: { organizationId, amount, note },
  };
}
