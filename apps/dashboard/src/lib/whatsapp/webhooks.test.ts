import assert from "node:assert/strict";
import test from "node:test";
import { hmacSha256Hex } from "./crypto";
import {
  ingestWebhookEvent,
  normalizeWhatsAppPayload,
  verifyWebhookChallenge,
} from "./webhooks";

test("WA webhook challenge verify", () => {
  const env = { META_WEBHOOK_VERIFY_TOKEN: "vt" };
  const ok = verifyWebhookChallenge(
    { mode: "subscribe", verifyToken: "vt", challenge: "99" },
    env,
  );
  assert.equal(ok.ok, true);
  const bad = verifyWebhookChallenge(
    { mode: "subscribe", verifyToken: "nope", challenge: "99" },
    env,
  );
  assert.equal(bad.ok, false);
});

test("reject invalid signatures; accept valid; dedupe", () => {
  const secret = "app-secret";
  const body = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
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

test("normalize inbound + status events", () => {
  const events = normalizeWhatsAppPayload({
    object: "whatsapp_business_account",
    entry: [
      {
        changes: [
          {
            field: "messages",
            value: {
              metadata: { phone_number_id: "pn1" },
              messages: [
                {
                  from: "919999999999",
                  id: "wamid.1",
                  timestamp: "1700000000",
                  text: { body: "hello" },
                },
              ],
              statuses: [
                { id: "wamid.out", status: "delivered", timestamp: "1700000001" },
              ],
            },
          },
        ],
      },
    ],
  });
  assert.ok(events.some((e) => e.kind === "inbound_message"));
  assert.ok(events.some((e) => e.kind === "status"));
});
