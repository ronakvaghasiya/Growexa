import { sha256Hex } from "./crypto";
import { isInstagramLiveSendAllowed, type MetaEnv } from "./gates";
import {
  evaluateMessagingPolicy,
  validateOutboundText,
  type MessageType,
  type PolicyDecision,
} from "./policy";
import {
  matchKeywordRules,
  selectTriggerRules,
  type AutomationRule,
} from "./rules";
import { renderTemplate } from "./templates";
import { assertTokenUsable, type IgAccountTokenState } from "./tokens";
import type { NormalizedIgEvent } from "./webhooks";

export type AutomationOutcome = {
  outcome: "eligible" | "delivered" | "failed" | "denied" | "skipped" | "deduped";
  messageType: MessageType | "none";
  ruleId: string | null;
  errorCode?: string;
  idempotencyKey: string;
  text?: string;
};

export type ProcessContext = {
  organizationId: string;
  account: IgAccountTokenState;
  rules: AutomationRule[];
  templates: Record<string, string>;
  /** Previously seen send idempotency keys */
  seenKeys: Set<string>;
  /** Loop prevention: recent outbound message ids we authored */
  recentOutboundMessageIds: Set<string>;
  optedOutUserIds: Set<string>;
  env?: MetaEnv;
  now?: number;
  humanAgentApproved?: boolean;
  /** When true, never call Meta — record eligible/denied only */
  dryRun?: boolean;
};

function makeIdemKey(parts: string[]): string {
  return sha256Hex(parts.join("|")).slice(0, 48);
}

function resolveReplyText(
  rule: AutomationRule,
  templates: Record<string, string>,
  vars: Record<string, string>,
): { ok: true; text: string } | { ok: false; errorCode: string; error: string } {
  const body = rule.replyBody ?? (rule.templateId ? templates[rule.templateId] : null);
  if (!body) return { ok: false, errorCode: "reply_missing", error: "No reply body" };
  return renderTemplate(body, vars);
}

function gateSend(
  ctx: ProcessContext,
  messageType: MessageType,
  userMessageAt: number | null,
  fromId: string,
): PolicyDecision & { tokenOk: boolean } {
  const env = ctx.env ?? process.env;
  const token = assertTokenUsable(ctx.account, env, ctx.now);
  const policy = evaluateMessagingPolicy({
    messageType,
    userMessageAt,
    now: ctx.now,
    optedOut: ctx.optedOutUserIds.has(fromId),
    humanAgentApproved: ctx.humanAgentApproved ?? false,
    liveSendAllowed: isInstagramLiveSendAllowed(env) && !(ctx.dryRun ?? true),
    // dryRun defaults true in scaffolding so unit tests never imply live Meta
    accountActive: ctx.account.status === "connected",
    tokenUsable: token.ok,
  });
  // For scaffolding dry-run eligibility checks, re-evaluate with dry policy that still
  // enforces unsolicited/window/opt-out but treats live gate separately.
  if (ctx.dryRun !== false) {
    const dryPolicy = evaluateMessagingPolicy({
      messageType,
      userMessageAt,
      now: ctx.now,
      optedOut: ctx.optedOutUserIds.has(fromId),
      humanAgentApproved: ctx.humanAgentApproved ?? false,
      liveSendAllowed: true, // evaluate business rules independently of Meta gate
      accountActive: ctx.account.status === "connected",
      tokenUsable: token.ok,
    });
    if (!dryPolicy.allowed) {
      return { ...dryPolicy, tokenOk: token.ok };
    }
    // Still surface live gate as denied for actual delivery
    if (!isInstagramLiveSendAllowed(env)) {
      return {
        allowed: false,
        errorCode: "live_send_gated",
        error: "Live Instagram sends gated",
        tokenOk: token.ok,
      };
    }
    return { allowed: true, tokenOk: token.ok };
  }
  return { ...policy, tokenOk: token.ok };
}

export function processNormalizedEvent(
  event: NormalizedIgEvent,
  ctx: ProcessContext,
): AutomationOutcome[] {
  if (event.kind === "unsupported") {
    return [
      {
        outcome: "skipped",
        messageType: "none",
        ruleId: null,
        errorCode: event.reason,
        idempotencyKey: makeIdemKey([ctx.organizationId, event.providerEventId, "skip"]),
      },
    ];
  }

  if (event.kind === "comment") {
    return processCommentToDm(event, ctx);
  }
  if (event.kind === "dm") {
    return processKeywordDm(event, ctx);
  }
  return processStoryReply(event, ctx);
}

function processCommentToDm(
  event: Extract<NormalizedIgEvent, { kind: "comment" }>,
  ctx: ProcessContext,
): AutomationOutcome[] {
  const rules = selectTriggerRules(ctx.rules, "comment_to_dm");
  if (rules.length === 0) {
    return [
      {
        outcome: "skipped",
        messageType: "private_reply_comment",
        ruleId: null,
        errorCode: "no_rule",
        idempotencyKey: makeIdemKey([ctx.organizationId, event.providerEventId, "norule"]),
      },
    ];
  }
  const rule = rules[0]!;
  const idempotencyKey = makeIdemKey([ctx.organizationId, event.commentId, rule.id]);
  if (ctx.seenKeys.has(idempotencyKey)) {
    return [{ outcome: "deduped", messageType: "private_reply_comment", ruleId: rule.id, idempotencyKey }];
  }

  // No bulk: one private reply per comment event / rule
  const reply = resolveReplyText(rule, ctx.templates, {
    username: "",
    media_id: event.mediaId,
    keyword: "",
    first_name: "",
  });
  if (!reply.ok) {
    return [{ outcome: "denied", messageType: "private_reply_comment", ruleId: rule.id, errorCode: reply.errorCode, idempotencyKey }];
  }

  const gate = gateSend(ctx, "private_reply_comment", ctx.now ?? Date.now(), event.fromId);
  if (!gate.allowed) {
    const outcome = gate.errorCode === "live_send_gated" ? "eligible" : "denied";
    // eligible = would send if Meta live; denied = policy hard stop
    return [
      {
        outcome: outcome === "eligible" ? "eligible" : "denied",
        messageType: "private_reply_comment",
        ruleId: rule.id,
        errorCode: gate.errorCode,
        idempotencyKey,
        text: reply.text,
      },
    ];
  }

  return [
    {
      outcome: "delivered",
      messageType: "private_reply_comment",
      ruleId: rule.id,
      idempotencyKey,
      text: reply.text,
    },
  ];
}

function processKeywordDm(
  event: Extract<NormalizedIgEvent, { kind: "dm" }>,
  ctx: ProcessContext,
): AutomationOutcome[] {
  // Loop prevention: ignore our own outbound echoes
  if (ctx.recentOutboundMessageIds.has(event.messageId)) {
    return [
      {
        outcome: "skipped",
        messageType: "dm_reply",
        ruleId: null,
        errorCode: "loop_prevented",
        idempotencyKey: makeIdemKey([ctx.organizationId, event.messageId, "loop"]),
      },
    ];
  }

  const rule = matchKeywordRules(ctx.rules, event.text);
  if (!rule) {
    return [
      {
        outcome: "skipped",
        messageType: "dm_reply",
        ruleId: null,
        errorCode: "no_match",
        idempotencyKey: makeIdemKey([ctx.organizationId, event.messageId, "nomatch"]),
      },
    ];
  }

  const idempotencyKey = makeIdemKey([ctx.organizationId, event.messageId, rule.id]);
  if (ctx.seenKeys.has(idempotencyKey)) {
    return [{ outcome: "deduped", messageType: "dm_reply", ruleId: rule.id, idempotencyKey }];
  }

  const matchedKw = rule.keywords.find((k) => event.text.toLowerCase().includes(k)) ?? "";
  const reply = resolveReplyText(rule, ctx.templates, {
    username: "",
    keyword: matchedKw,
    first_name: "",
    media_id: "",
  });
  if (!reply.ok) {
    return [{ outcome: "denied", messageType: "dm_reply", ruleId: rule.id, errorCode: reply.errorCode, idempotencyKey }];
  }

  const gate = gateSend(ctx, "dm_reply", event.timestamp, event.fromId);
  if (!gate.allowed) {
    return [
      {
        outcome: gate.errorCode === "live_send_gated" ? "eligible" : "denied",
        messageType: "dm_reply",
        ruleId: rule.id,
        errorCode: gate.errorCode,
        idempotencyKey,
        text: reply.text,
      },
    ];
  }

  return [
    {
      outcome: "delivered",
      messageType: "dm_reply",
      ruleId: rule.id,
      idempotencyKey,
      text: reply.text,
    },
  ];
}

function processStoryReply(
  event: Extract<NormalizedIgEvent, { kind: "story_reply" }>,
  ctx: ProcessContext,
): AutomationOutcome[] {
  const rules = selectTriggerRules(ctx.rules, "story_reply");
  if (rules.length === 0) {
    return [
      {
        outcome: "skipped",
        messageType: "story_reply",
        ruleId: null,
        errorCode: "no_rule",
        idempotencyKey: makeIdemKey([ctx.organizationId, event.messageId, "norule"]),
      },
    ];
  }
  const rule = rules[0]!;
  const idempotencyKey = makeIdemKey([ctx.organizationId, event.messageId, rule.id]);
  if (ctx.seenKeys.has(idempotencyKey)) {
    return [{ outcome: "deduped", messageType: "story_reply", ruleId: rule.id, idempotencyKey }];
  }

  const reply = resolveReplyText(rule, ctx.templates, {
    username: "",
    keyword: "",
    first_name: "",
    media_id: event.storyId,
  });
  if (!reply.ok) {
    return [{ outcome: "denied", messageType: "story_reply", ruleId: rule.id, errorCode: reply.errorCode, idempotencyKey }];
  }

  const textCheck = validateOutboundText(reply.text);
  if (!textCheck.allowed) {
    return [{ outcome: "denied", messageType: "story_reply", ruleId: rule.id, errorCode: textCheck.errorCode, idempotencyKey }];
  }

  const gate = gateSend(ctx, "story_reply", event.timestamp, event.fromId);
  if (!gate.allowed) {
    return [
      {
        outcome: gate.errorCode === "live_send_gated" ? "eligible" : "denied",
        messageType: "story_reply",
        ruleId: rule.id,
        errorCode: gate.errorCode,
        idempotencyKey,
        text: reply.text,
      },
    ];
  }

  return [
    {
      outcome: "delivered",
      messageType: "story_reply",
      ruleId: rule.id,
      idempotencyKey,
      text: reply.text,
    },
  ];
}

/** Explicit deny helper for unsolicited bulk attempts. */
export function denyUnsolicitedBulk(organizationId: string): AutomationOutcome {
  return {
    outcome: "denied",
    messageType: "unsolicited",
    ruleId: null,
    errorCode: "unsolicited_forbidden",
    idempotencyKey: makeIdemKey([organizationId, "unsolicited", String(Date.now())]),
  };
}
