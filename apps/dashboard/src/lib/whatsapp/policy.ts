/**
 * WhatsApp messaging policy — COMPLIANCE.md Part C.3.
 * Unsolicited / cold outreach always denied. Templates required outside 24h window.
 */

export const SERVICE_WINDOW_MS = 24 * 60 * 60 * 1000;
export const MAX_WA_MESSAGE_LENGTH = 4096;

export type WaOutboundKind =
  | "session_reply"
  | "approved_template"
  | "unsolicited"
  | "template_outside_window";

export type WaPolicyContext = {
  kind: WaOutboundKind;
  /** Epoch ms of last user→business message that opened the service window */
  userMessageAt: number | null;
  now?: number;
  optedOut?: boolean;
  hasOptIn?: boolean;
  templateApproved?: boolean;
  liveSendAllowed: boolean;
  accountActive: boolean;
  tokenUsable: boolean;
  spendCapExceeded?: boolean;
};

export type PolicyDecision =
  | { allowed: true }
  | { allowed: false; errorCode: string; error: string };

export function evaluateWhatsAppPolicy(ctx: WaPolicyContext): PolicyDecision {
  if (!ctx.liveSendAllowed) {
    return { allowed: false, errorCode: "live_send_gated", error: "Live WhatsApp sends gated" };
  }
  if (!ctx.accountActive) {
    return { allowed: false, errorCode: "account_inactive", error: "Account not connected" };
  }
  if (!ctx.tokenUsable) {
    return { allowed: false, errorCode: "token_unusable", error: "Token expired or missing" };
  }
  if (ctx.optedOut) {
    return { allowed: false, errorCode: "opted_out", error: "User opted out" };
  }
  if (ctx.spendCapExceeded) {
    return { allowed: false, errorCode: "spend_cap", error: "Workspace spend cap exceeded" };
  }
  if (ctx.kind === "unsolicited") {
    return {
      allowed: false,
      errorCode: "unsolicited_forbidden",
      error: "Unsolicited messaging excluded by product policy",
    };
  }

  const now = ctx.now ?? Date.now();

  if (ctx.kind === "session_reply") {
    if (ctx.userMessageAt == null) {
      return { allowed: false, errorCode: "no_user_message", error: "No open service window" };
    }
    const age = now - ctx.userMessageAt;
    if (age < 0) {
      return { allowed: false, errorCode: "invalid_window", error: "Invalid message timestamp" };
    }
    if (age > SERVICE_WINDOW_MS) {
      return {
        allowed: false,
        errorCode: "window_expired",
        error: "24-hour customer service window expired — use approved template",
      };
    }
    return { allowed: true };
  }

  // approved_template / template_outside_window
  if (!ctx.templateApproved) {
    return { allowed: false, errorCode: "template_not_approved", error: "Template not approved" };
  }
  if (ctx.hasOptIn === false) {
    return { allowed: false, errorCode: "opt_in_required", error: "Opt-in required for templates" };
  }
  return { allowed: true };
}

export function validateOutboundText(text: string): PolicyDecision & { normalized?: string } {
  const normalized = text.trim();
  if (!normalized) {
    return { allowed: false, errorCode: "empty_message", error: "Message empty" };
  }
  if (normalized.length > MAX_WA_MESSAGE_LENGTH) {
    return {
      allowed: false,
      errorCode: "message_too_long",
      error: `Max ${MAX_WA_MESSAGE_LENGTH} characters`,
    };
  }
  return { allowed: true, normalized };
}

export function isWithinServiceWindow(userMessageAt: number | null, now = Date.now()): boolean {
  if (userMessageAt == null) return false;
  const age = now - userMessageAt;
  return age >= 0 && age <= SERVICE_WINDOW_MS;
}
