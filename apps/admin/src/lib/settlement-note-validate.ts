/** Manual/estimated settlement notes — never payment provider success. */

export type SettlementNoteInput = {
  note: string;
  kind?: string;
  organizationId?: string;
  earningsLedgerId?: string;
  campaignSettlementId?: string;
  amountMinor?: string;
};

export type SettlementNoteValue = {
  note: string;
  kind: "manual" | "estimated";
  organizationId: string | null;
  earningsLedgerId: string | null;
  campaignSettlementId: string | null;
  amountMinor: number | null;
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function stripTags(raw: string): string {
  return raw.replace(/<[^>]*>/g, "").trim();
}

function optionalUuid(raw: string | undefined): string | null | "invalid" {
  const v = stripTags(raw ?? "");
  if (!v) return null;
  if (!UUID_RE.test(v)) return "invalid";
  return v;
}

export function validateSettlementNote(
  input: SettlementNoteInput,
  opts: { forceEstimated: boolean } = { forceEstimated: true },
): { ok: true; value: SettlementNoteValue } | { ok: false; error: string } {
  const note = stripTags(input.note).slice(0, 500);
  if (note.length < 1) return { ok: false, error: "invalid_note" };

  const organizationId = optionalUuid(input.organizationId);
  if (organizationId === "invalid") return { ok: false, error: "invalid_organization_id" };
  const earningsLedgerId = optionalUuid(input.earningsLedgerId);
  if (earningsLedgerId === "invalid") return { ok: false, error: "invalid_earnings_id" };
  const campaignSettlementId = optionalUuid(input.campaignSettlementId);
  if (campaignSettlementId === "invalid") return { ok: false, error: "invalid_settlement_id" };

  if (!organizationId && !earningsLedgerId && !campaignSettlementId) {
    return { ok: false, error: "ref_required" };
  }

  let amountMinor: number | null = null;
  const amountRaw = stripTags(input.amountMinor ?? "");
  if (amountRaw) {
    const n = Number(amountRaw);
    if (!Number.isInteger(n) || n < 0) return { ok: false, error: "invalid_amount" };
    amountMinor = n;
  }

  const requested = stripTags(input.kind ?? "estimated");
  const kind: "manual" | "estimated" =
    opts.forceEstimated || requested !== "manual" ? "estimated" : "manual";

  return {
    ok: true,
    value: {
      note,
      kind,
      organizationId,
      earningsLedgerId,
      campaignSettlementId,
      amountMinor,
    },
  };
}
