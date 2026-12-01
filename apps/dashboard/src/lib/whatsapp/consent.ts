export type ConsentStatus = "opted_in" | "opted_out" | "unknown";

export type ConsentRecord = {
  organizationId: string;
  waUserId: string;
  status: ConsentStatus;
  source: string;
  evidence: string | null;
  optedInAt: number | null;
  optedOutAt: number | null;
};

export type ConsentMutation =
  | { ok: true; record: ConsentRecord }
  | { ok: false; errorCode: string; error: string };

const OPT_OUT_KEYWORDS = new Set(["stop", "unsubscribe", "cancel", "optout", "opt-out", "end"]);

export function normalizeWaUserId(raw: string): string {
  return raw.replace(/[^\d+]/g, "").slice(0, 64);
}

export function detectOptOutKeyword(text: string): boolean {
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9+-]+/)
    .filter(Boolean);
  return tokens.some((t) => OPT_OUT_KEYWORDS.has(t));
}

export function recordOptIn(input: {
  organizationId: string;
  waUserId: string;
  source: string;
  evidence?: string | null;
  now?: number;
}): ConsentMutation {
  const waUserId = normalizeWaUserId(input.waUserId);
  if (!input.organizationId || !waUserId) {
    return { ok: false, errorCode: "invalid_user", error: "organizationId and waUserId required" };
  }
  const now = input.now ?? Date.now();
  return {
    ok: true,
    record: {
      organizationId: input.organizationId,
      waUserId,
      status: "opted_in",
      source: input.source.trim().slice(0, 80) || "manual",
      evidence: input.evidence?.trim().slice(0, 500) ?? null,
      optedInAt: now,
      optedOutAt: null,
    },
  };
}

export function recordOptOut(input: {
  organizationId: string;
  waUserId: string;
  source: string;
  evidence?: string | null;
  now?: number;
}): ConsentMutation {
  const waUserId = normalizeWaUserId(input.waUserId);
  if (!input.organizationId || !waUserId) {
    return { ok: false, errorCode: "invalid_user", error: "organizationId and waUserId required" };
  }
  const now = input.now ?? Date.now();
  return {
    ok: true,
    record: {
      organizationId: input.organizationId,
      waUserId,
      status: "opted_out",
      source: input.source.trim().slice(0, 80) || "keyword",
      evidence: input.evidence?.trim().slice(0, 500) ?? null,
      optedInAt: null,
      optedOutAt: now,
    },
  };
}

/** Server-side eligibility for automated / template sends. */
export function isMessagingEligible(record: ConsentRecord | null, opts?: { requireOptIn?: boolean }): {
  eligible: boolean;
  errorCode?: string;
} {
  if (record?.status === "opted_out") {
    return { eligible: false, errorCode: "opted_out" };
  }
  if (opts?.requireOptIn && record?.status !== "opted_in") {
    return { eligible: false, errorCode: "opt_in_required" };
  }
  return { eligible: true };
}
