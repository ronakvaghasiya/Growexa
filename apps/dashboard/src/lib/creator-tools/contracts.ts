/** Collaboration contract drafts — templates only; not e-sign / legally executed. */

export type ContractDraftInput = {
  title: string;
  counterpartyName: string;
  bodyMarkdown: string;
  feeMinor?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
};

export type ContractDraftResult =
  | {
      ok: true;
      value: {
        title: string;
        counterpartyName: string;
        bodyMarkdown: string;
        feeMinor: number | null;
        currency: "INR";
        startsAt: string | null;
        endsAt: string | null;
        status: "draft";
      };
    }
  | { ok: false; error: string };

export function defaultCollabContractBody(input: {
  creatorName: string;
  brandName: string;
  deliverables: string;
  feeInr: string;
}): string {
  return `# Collaboration agreement (draft)

**Parties:** ${input.creatorName} ("Creator") and ${input.brandName} ("Brand").

## 1. Deliverables
${input.deliverables}

## 2. Fee
${input.feeInr} INR (exclusive of applicable taxes unless stated).

## 3. Disclosure
Creator will comply with applicable advertising disclosure rules (e.g. #ad / paid partnership).

## 4. Usage rights
Brand may repost deliverables with credit for 90 days unless otherwise agreed in writing.

## 5. Status
This document is a **Growexa draft template** — not executed e-sign and not legal advice.
`;
}

export function validateContractDraft(input: ContractDraftInput): ContractDraftResult {
  const title = input.title?.trim() ?? "";
  if (title.length < 1 || title.length > 200) return { ok: false, error: "invalid_title" };
  const counterpartyName = input.counterpartyName?.trim() ?? "";
  if (counterpartyName.length < 1 || counterpartyName.length > 200) {
    return { ok: false, error: "invalid_counterparty" };
  }
  const bodyMarkdown = input.bodyMarkdown?.trim() ?? "";
  if (bodyMarkdown.length < 1 || bodyMarkdown.length > 50000) {
    return { ok: false, error: "invalid_body" };
  }
  let feeMinor: number | null = null;
  if (input.feeMinor !== undefined && input.feeMinor !== null) {
    if (!Number.isInteger(input.feeMinor) || input.feeMinor <= 0) {
      return { ok: false, error: "invalid_fee" };
    }
    feeMinor = input.feeMinor;
  }
  return {
    ok: true,
    value: {
      title,
      counterpartyName,
      bodyMarkdown,
      feeMinor,
      currency: "INR",
      startsAt: input.startsAt ?? null,
      endsAt: input.endsAt ?? null,
      status: "draft",
    },
  };
}
