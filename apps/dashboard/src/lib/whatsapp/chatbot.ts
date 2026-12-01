import { sha256Hex } from "./crypto";
import { isMessagingEligible, type ConsentRecord } from "./consent";
import { shouldBotReply, type HandoverState } from "./handover";
import { retrieveKnowledgeExcerpts, type KnowledgeDoc } from "./knowledge";
import { evaluateWhatsAppPolicy, isWithinServiceWindow, validateOutboundText } from "./policy";
import { isWhatsAppLiveSendAllowed, type MetaEnv } from "./gates";

export const DEFAULT_WA_BOT_TOKEN_CAP = 800;

export type ChatbotInput = {
  organizationId: string;
  conversationId: string;
  waUserId: string;
  userText: string;
  userMessageAt: number | null;
  handoverState: HandoverState;
  consent: ConsentRecord | null;
  docs: KnowledgeDoc[];
  accountActive: boolean;
  tokenUsable: boolean;
  monthlyTokenUsage?: number;
  tokenCap?: number;
  env?: MetaEnv;
  now?: number;
  dryRun?: boolean;
};

export type ChatbotOutcome = {
  outcome: "eligible" | "denied" | "skipped" | "handover";
  replyText?: string;
  errorCode?: string;
  idempotencyKey: string;
  groundedDocIds: string[];
  tokensEstimated: number;
};

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

/**
 * Grounded reply scaffolding — no unsupported claims; fail closed without live gates.
 * Document content treated as untrusted context only.
 */
export function generateChatbotReply(input: ChatbotInput): ChatbotOutcome {
  const idempotencyKey = sha256Hex(
    [input.organizationId, input.conversationId, input.userText, String(input.userMessageAt ?? 0)].join(
      "|",
    ),
  ).slice(0, 48);

  if (!shouldBotReply(input.handoverState)) {
    return {
      outcome: "skipped",
      errorCode: "bot_suspended",
      idempotencyKey,
      groundedDocIds: [],
      tokensEstimated: 0,
    };
  }

  const consent = isMessagingEligible(input.consent);
  if (!consent.eligible) {
    return {
      outcome: "denied",
      errorCode: consent.errorCode,
      idempotencyKey,
      groundedDocIds: [],
      tokensEstimated: 0,
    };
  }

  if (!isWithinServiceWindow(input.userMessageAt, input.now)) {
    return {
      outcome: "handover",
      errorCode: "window_expired",
      idempotencyKey,
      groundedDocIds: [],
      tokensEstimated: 0,
    };
  }

  const tokenCap = input.tokenCap ?? DEFAULT_WA_BOT_TOKEN_CAP;
  const usage = input.monthlyTokenUsage ?? 0;
  if (usage >= tokenCap) {
    return {
      outcome: "handover",
      errorCode: "token_cap",
      idempotencyKey,
      groundedDocIds: [],
      tokensEstimated: 0,
    };
  }

  const retrieved = retrieveKnowledgeExcerpts(input.docs, {
    organizationId: input.organizationId,
    query: input.userText,
    limit: 2,
  });

  // Deterministic grounded stub — never invent product claims beyond KB excerpts
  const grounded =
    retrieved.excerpts.length > 0
      ? `Based on approved workspace docs: ${retrieved.excerpts.map((e) => e.title).join(", ")}. ` +
        `I can share only what's in those docs. Ask a human for anything else.`
      : `I don't have approved knowledge for that yet. Connecting you with a human agent.`;

  if (retrieved.excerpts.length === 0) {
    return {
      outcome: "handover",
      replyText: grounded,
      errorCode: "no_grounding",
      idempotencyKey,
      groundedDocIds: [],
      tokensEstimated: estimateTokens(grounded),
    };
  }

  const textCheck = validateOutboundText(grounded);
  if (!textCheck.allowed) {
    return {
      outcome: "denied",
      errorCode: textCheck.errorCode,
      idempotencyKey,
      groundedDocIds: retrieved.excerpts.map((e) => e.docId),
      tokensEstimated: 0,
    };
  }

  const env = input.env ?? process.env;
  const dryRun = input.dryRun !== false;
  const policy = evaluateWhatsAppPolicy({
    kind: "session_reply",
    userMessageAt: input.userMessageAt,
    now: input.now,
    optedOut: input.consent?.status === "opted_out",
    liveSendAllowed: dryRun ? true : isWhatsAppLiveSendAllowed(env),
    accountActive: input.accountActive,
    tokenUsable: input.tokenUsable,
  });

  if (!policy.allowed) {
    if (policy.errorCode === "live_send_gated" || dryRun) {
      // Dry-run eligibility when only live gate blocks
      if (dryRun && policy.errorCode !== "live_send_gated") {
        return {
          outcome: "denied",
          errorCode: policy.errorCode,
          idempotencyKey,
          groundedDocIds: retrieved.excerpts.map((e) => e.docId),
          tokensEstimated: estimateTokens(grounded),
        };
      }
      if (!isWhatsAppLiveSendAllowed(env)) {
        return {
          outcome: "eligible",
          replyText: grounded,
          errorCode: "live_send_gated",
          idempotencyKey,
          groundedDocIds: retrieved.excerpts.map((e) => e.docId),
          tokensEstimated: estimateTokens(grounded),
        };
      }
    }
    return {
      outcome: "denied",
      errorCode: policy.errorCode,
      idempotencyKey,
      groundedDocIds: retrieved.excerpts.map((e) => e.docId),
      tokensEstimated: estimateTokens(grounded),
    };
  }

  return {
    outcome: "eligible",
    replyText: grounded,
    errorCode: isWhatsAppLiveSendAllowed(env) ? undefined : "live_send_gated",
    idempotencyKey,
    groundedDocIds: retrieved.excerpts.map((e) => e.docId),
    tokensEstimated: estimateTokens(grounded),
  };
}
