/**
 * Central Instagram messaging policy — COMPLIANCE.md Part C.
 * Unsolicited / cold outreach is always denied.
 */

export const STANDARD_MESSAGING_WINDOW_MS = 24 * 60 * 60 * 1000;
export const HUMAN_AGENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_IG_MESSAGE_LENGTH = 1000;

export type MessageType =
  | "private_reply_comment"
  | "dm_reply"
  | "story_reply"
  | "unsolicited"
  | "template_outside_window";

export type PolicyContext = {
  messageType: MessageType;
  /** Epoch ms of the user→business message that opened the window */
  userMessageAt: number | null;
  now?: number;
  optedOut?: boolean;
  humanAgentApproved?: boolean;
  /** Live Meta review gate already checked by caller for sends */
  liveSendAllowed: boolean;
  accountActive: boolean;
  tokenUsable: boolean;
};

export type PolicyDecision =
  | { allowed: true }
  | { allowed: false; errorCode: string; error: string };

export function evaluateMessagingPolicy(ctx: PolicyContext): PolicyDecision {
  if (!ctx.liveSendAllowed) {
    return { allowed: false, errorCode: "live_send_gated", error: "Live Instagram sends gated" };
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
  if (ctx.messageType === "unsolicited") {
    return {
      allowed: false,
      errorCode: "unsolicited_forbidden",
      error: "Unsolicited messaging excluded by product policy",
    };
  }

  const now = ctx.now ?? Date.now();
  if (ctx.userMessageAt == null) {
    return {
      allowed: false,
      errorCode: "no_user_message",
      error: "No user-initiated message window",
    };
  }

  const age = now - ctx.userMessageAt;
  if (age < 0) {
    return { allowed: false, errorCode: "invalid_window", error: "Invalid message timestamp" };
  }

  if (ctx.messageType === "private_reply_comment") {
    // Private replies to comments are a Meta-supported path when eligible;
    // still require a recent comment event timestamp within standard window.
    if (age > STANDARD_MESSAGING_WINDOW_MS) {
      return { allowed: false, errorCode: "window_expired", error: "Comment reply window expired" };
    }
    return { allowed: true };
  }

  if (age <= STANDARD_MESSAGING_WINDOW_MS) {
    return { allowed: true };
  }

  if (ctx.humanAgentApproved && age <= HUMAN_AGENT_WINDOW_MS) {
    return { allowed: true };
  }

  return {
    allowed: false,
    errorCode: "window_expired",
    error: "Messaging window expired",
  };
}

export function validateOutboundText(text: string): PolicyDecision & { normalized?: string } {
  const normalized = text.trim();
  if (!normalized) {
    return { allowed: false, errorCode: "empty_message", error: "Message empty" };
  }
  if (normalized.length > MAX_IG_MESSAGE_LENGTH) {
    return {
      allowed: false,
      errorCode: "message_too_long",
      error: `Max ${MAX_IG_MESSAGE_LENGTH} characters`,
    };
  }
  return { allowed: true, normalized };
}
