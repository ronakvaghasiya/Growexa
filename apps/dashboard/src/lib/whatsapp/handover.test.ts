import assert from "node:assert/strict";
import test from "node:test";
import { shouldBotReply, transitionHandover } from "./handover";

test("atomic handover suspends bot; audits transition", () => {
  const result = transitionHandover({
    conversation: {
      conversationId: "c1",
      organizationId: "org",
      handoverState: "bot",
      assignedAgentId: null,
    },
    toState: "human",
    actorUserId: "agent1",
    reason: "user requested",
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.botSuspended, true);
  assert.equal(result.conversation.handoverState, "human");
  assert.equal(result.audit.fromState, "bot");
  assert.equal(shouldBotReply(result.conversation.handoverState), false);

  const invalid = transitionHandover({
    conversation: result.conversation,
    toState: "queued",
    actorUserId: "agent1",
  });
  // human → queued not allowed
  assert.equal(invalid.ok, false);
});
