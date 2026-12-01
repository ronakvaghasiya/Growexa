import assert from "node:assert/strict";
import test from "node:test";
import {
  applyDeliveryReceipt,
  listConversationsForOrg,
  paginateMessages,
  redactMessageForLog,
} from "./inbox";

test("tenant isolation on conversation list", () => {
  const list = listConversationsForOrg(
    [
      {
        id: "1",
        organizationId: "a",
        waUserId: "1",
        status: "open",
        handoverState: "bot",
        lastMessageAt: 2,
      },
      {
        id: "2",
        organizationId: "b",
        waUserId: "2",
        status: "open",
        handoverState: "bot",
        lastMessageAt: 3,
      },
    ],
    "a",
  );
  assert.equal(list.length, 1);
  assert.equal(list[0]!.id, "1");
});

test("paginate + delivery progression + redaction", () => {
  const messages = Array.from({ length: 5 }, (_, i) => ({
    id: String(i),
    organizationId: "org",
    conversationId: "c1",
    direction: "inbound" as const,
    body: "hi",
    deliveryStatus: "received" as const,
    createdAt: 1000 - i,
  }));
  const page = paginateMessages(messages, {
    organizationId: "org",
    conversationId: "c1",
    limit: 2,
  });
  assert.equal(page.items.length, 2);
  assert.equal(page.hasMore, true);

  const updated = applyDeliveryReceipt(
    { ...messages[0]!, deliveryStatus: "sent" },
    "delivered",
  );
  assert.equal(updated.deliveryStatus, "delivered");

  assert.match(redactMessageForLog("call +91 98765 43210"), /\[phone\]/);
});
