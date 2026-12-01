import assert from "node:assert/strict";
import test from "node:test";
import {
  denyUnsolicitedBulk,
  processNormalizedEvent,
  type ProcessContext,
} from "./automation";
import { encryptAccessToken } from "./tokens";
import type { AutomationRule } from "./rules";

const KEY = "d".repeat(64);
const env = {
  META_APP_ID: "app",
  META_APP_SECRET: "secret",
  IG_TOKEN_ENCRYPTION_KEY: KEY,
  META_APP_REVIEW_STATUS: "pending",
};

function baseCtx(overrides: Partial<ProcessContext> = {}): ProcessContext {
  const rules: AutomationRule[] = [
    {
      id: "r-comment",
      organizationId: "org",
      igAccountId: "ig1",
      name: "Comment DM",
      triggerType: "comment_to_dm",
      keywords: [],
      conditions: {},
      templateId: null,
      replyBody: "Thanks for commenting!",
      priority: 1,
      enabled: true,
    },
    {
      id: "r-kw",
      organizationId: "org",
      igAccountId: "ig1",
      name: "Price",
      triggerType: "keyword_dm",
      keywords: ["price"],
      conditions: {},
      templateId: null,
      replyBody: "Price info for {{keyword}}",
      priority: 1,
      enabled: true,
    },
    {
      id: "r-story",
      organizationId: "org",
      igAccountId: "ig1",
      name: "Story",
      triggerType: "story_reply",
      keywords: [],
      conditions: {},
      templateId: null,
      replyBody: "Thanks for the story reply!",
      priority: 1,
      enabled: true,
    },
  ];

  return {
    organizationId: "org",
    account: {
      organizationId: "org",
      igUserId: "ig1",
      status: "connected",
      scopes: ["instagram_business_basic", "instagram_business_manage_messages"],
      encrypted: encryptAccessToken("tok", env),
      expiresAt: Date.now() + 3_600_000,
      refreshLockUntil: null,
    },
    rules,
    templates: {},
    seenKeys: new Set(),
    recentOutboundMessageIds: new Set(),
    optedOutUserIds: new Set(),
    env,
    now: Date.now(),
    dryRun: true,
    ...overrides,
  };
}

test("comment-to-dm eligible when gated; dedupe; no unsolicited bulk", () => {
  const ctx = baseCtx();
  const out = processNormalizedEvent(
    {
      kind: "comment",
      providerEventId: "c1",
      igUserId: "ig1",
      commentId: "c1",
      mediaId: "m1",
      text: "info",
      fromId: "u1",
    },
    ctx,
  );
  assert.equal(out[0]?.outcome, "eligible");
  assert.equal(out[0]?.errorCode, "live_send_gated");

  ctx.seenKeys.add(out[0]!.idempotencyKey);
  const dup = processNormalizedEvent(
    {
      kind: "comment",
      providerEventId: "c1",
      igUserId: "ig1",
      commentId: "c1",
      mediaId: "m1",
      text: "info",
      fromId: "u1",
    },
    ctx,
  );
  assert.equal(dup[0]?.outcome, "deduped");

  const bulk = denyUnsolicitedBulk("org");
  assert.equal(bulk.outcome, "denied");
  assert.equal(bulk.errorCode, "unsolicited_forbidden");
});

test("keyword dm precedence + loop prevention + opt-out", () => {
  const ctx = baseCtx();
  const hit = processNormalizedEvent(
    {
      kind: "dm",
      providerEventId: "m1",
      igUserId: "ig1",
      messageId: "m1",
      text: "What is the price?",
      fromId: "u1",
      timestamp: Date.now(),
    },
    ctx,
  );
  assert.equal(hit[0]?.outcome, "eligible");

  const loop = processNormalizedEvent(
    {
      kind: "dm",
      providerEventId: "out1",
      igUserId: "ig1",
      messageId: "out1",
      text: "price",
      fromId: "u1",
      timestamp: Date.now(),
    },
    { ...ctx, recentOutboundMessageIds: new Set(["out1"]) },
  );
  assert.equal(loop[0]?.errorCode, "loop_prevented");

  const opted = processNormalizedEvent(
    {
      kind: "dm",
      providerEventId: "m2",
      igUserId: "ig1",
      messageId: "m2",
      text: "price please",
      fromId: "u-opt",
      timestamp: Date.now(),
    },
    { ...ctx, optedOutUserIds: new Set(["u-opt"]) },
  );
  assert.equal(opted[0]?.outcome, "denied");
  assert.equal(opted[0]?.errorCode, "opted_out");
});

test("story reply + unsupported ignored", () => {
  const ctx = baseCtx();
  const story = processNormalizedEvent(
    {
      kind: "story_reply",
      providerEventId: "s1",
      igUserId: "ig1",
      messageId: "s1",
      text: "cool",
      fromId: "u1",
      storyId: "story1",
      timestamp: Date.now(),
    },
    ctx,
  );
  assert.equal(story[0]?.outcome, "eligible");

  const unsupported = processNormalizedEvent(
    { kind: "unsupported", providerEventId: "x", reason: "mentions" },
    ctx,
  );
  assert.equal(unsupported[0]?.outcome, "skipped");
});
