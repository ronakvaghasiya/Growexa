import assert from "node:assert/strict";
import test from "node:test";
import { hmacSha256Hex } from "./crypto";
import {
  ingestWebhookEvent,
  normalizeWebhookPayload,
  verifyWebhookChallenge,
} from "./webhooks";

test("webhook challenge verify", () => {
  const env = { META_WEBHOOK_VERIFY_TOKEN: "vt" };
  const ok = verifyWebhookChallenge(
    { mode: "subscribe", verifyToken: "vt", challenge: "12345" },
    env,
  );
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.challenge, "12345");

  const bad = verifyWebhookChallenge(
    { mode: "subscribe", verifyToken: "nope", challenge: "12345" },
    env,
  );
  assert.equal(bad.ok, false);
});

test("reject invalid signatures; accept valid; dedupe", () => {
  const secret = "app-secret";
  const body = JSON.stringify({ entry: [] });
  const sig = `sha256=${hmacSha256Hex(secret, body)}`;

  const bad = ingestWebhookEvent({
    rawBody: body,
    signatureHeader: "sha256=deadbeef",
    appSecret: secret,
    providerEventId: "e1",
    alreadySeen: false,
  });
  assert.equal(bad.ok, false);

  const good = ingestWebhookEvent({
    rawBody: body,
    signatureHeader: sig,
    appSecret: secret,
    providerEventId: "e1",
    alreadySeen: false,
  });
  assert.equal(good.ok, true);
  if (good.ok) assert.equal(good.status, "accepted");

  const dup = ingestWebhookEvent({
    rawBody: body,
    signatureHeader: sig,
    appSecret: secret,
    providerEventId: "e1",
    alreadySeen: true,
  });
  assert.equal(dup.ok, true);
  if (dup.ok) assert.equal(dup.status, "duplicate");
});

test("normalize comment/dm/story; unsupported ignored safely", () => {
  const events = normalizeWebhookPayload({
    entry: [
      {
        id: "page1",
        changes: [
          {
            field: "comments",
            value: { id: "c1", text: "hi", media: { id: "m1" }, from: { id: "u1" } },
          },
          { field: "mentions", value: { id: "x" } },
        ],
        messaging: [
          {
            sender: { id: "u2" },
            timestamp: 1_700_000_000_000,
            message: { mid: "m-dm", text: "price" },
          },
          {
            sender: { id: "u3" },
            timestamp: 1_700_000_000_000,
            message: {
              mid: "m-story",
              text: "nice",
              reply_to: { story: { id: "s1" } },
            },
          },
        ],
      },
    ],
  });
  assert.ok(events.some((e) => e.kind === "comment"));
  assert.ok(events.some((e) => e.kind === "dm"));
  assert.ok(events.some((e) => e.kind === "story_reply"));
  assert.ok(events.some((e) => e.kind === "unsupported"));
});
