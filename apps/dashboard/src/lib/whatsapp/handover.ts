export type HandoverState = "bot" | "queued" | "human" | "resolved";

export type ConversationHandover = {
  conversationId: string;
  organizationId: string;
  handoverState: HandoverState;
  assignedAgentId: string | null;
};

export type HandoverAudit = {
  conversationId: string;
  organizationId: string;
  actorUserId: string | null;
  fromState: HandoverState;
  toState: HandoverState;
  reason: string | null;
  createdAt: number;
};

export type HandoverResult =
  | { ok: true; conversation: ConversationHandover; audit: HandoverAudit; botSuspended: boolean }
  | { ok: false; errorCode: string; error: string };

const ALLOWED: Record<HandoverState, HandoverState[]> = {
  bot: ["queued", "human"],
  queued: ["human", "bot", "resolved"],
  human: ["bot", "resolved"],
  resolved: ["bot", "queued"],
};

/**
 * Atomic handover transition — callers must persist conversation + audit together.
 * When leaving bot, bot replies must be suspended.
 */
export function transitionHandover(input: {
  conversation: ConversationHandover;
  toState: HandoverState;
  actorUserId: string | null;
  reason?: string | null;
  assignedAgentId?: string | null;
  now?: number;
}): HandoverResult {
  const from = input.conversation.handoverState;
  if (!ALLOWED[from].includes(input.toState)) {
    return {
      ok: false,
      errorCode: "invalid_transition",
      error: `Cannot move ${from} → ${input.toState}`,
    };
  }
  if (input.toState === "human" && !input.assignedAgentId && !input.actorUserId) {
    return { ok: false, errorCode: "agent_required", error: "Human handover needs an agent" };
  }

  const conversation: ConversationHandover = {
    ...input.conversation,
    handoverState: input.toState,
    assignedAgentId:
      input.toState === "human"
        ? (input.assignedAgentId ?? input.actorUserId)
        : input.toState === "bot"
          ? null
          : input.conversation.assignedAgentId,
  };

  const audit: HandoverAudit = {
    conversationId: conversation.conversationId,
    organizationId: conversation.organizationId,
    actorUserId: input.actorUserId,
    fromState: from,
    toState: input.toState,
    reason: input.reason?.trim().slice(0, 240) ?? null,
    createdAt: input.now ?? Date.now(),
  };

  return {
    ok: true,
    conversation,
    audit,
    botSuspended: conversation.handoverState !== "bot",
  };
}

export function shouldBotReply(handoverState: HandoverState): boolean {
  return handoverState === "bot";
}
