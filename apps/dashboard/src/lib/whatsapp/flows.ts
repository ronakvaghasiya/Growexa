import { sha256Hex } from "./crypto";

/** Explicit deny helper for unsolicited bulk / cold outreach attempts. */
export function denyUnsolicited(organizationId: string): {
  outcome: "denied";
  messageType: "unsolicited";
  errorCode: "unsolicited_forbidden";
  idempotencyKey: string;
} {
  return {
    outcome: "denied",
    messageType: "unsolicited",
    errorCode: "unsolicited_forbidden",
    idempotencyKey: sha256Hex([organizationId, "unsolicited", String(Date.now())].join("|")).slice(
      0,
      48,
    ),
  };
}
