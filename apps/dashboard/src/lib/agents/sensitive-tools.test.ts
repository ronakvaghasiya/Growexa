import assert from "node:assert/strict";
import test from "node:test";
import { executeApprovedSensitiveTool } from "./runtime";

function mockDb(handlers: {
  lead?: { id: string; status: string } | null;
  conv?: { id: string } | null;
  onLeadUpdate?: (status: string) => void;
  onMessageInsert?: (body: string) => void;
}) {
  return {
    from: (table: string) => {
      const chain: Record<string, unknown> = {};
      const self = () => chain;
      chain.select = () => self();
      chain.eq = () => self();
      chain.maybeSingle = async () => {
        if (table === "leads") return { data: handlers.lead ?? null, error: null };
        if (table === "sim_conversations") return { data: handlers.conv ?? null, error: null };
        return { data: null, error: null };
      };
      chain.update = (payload: { status?: string }) => {
        if (table === "leads" && payload.status && handlers.onLeadUpdate) {
          handlers.onLeadUpdate(payload.status);
        }
        return {
          eq: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      };
      chain.insert = async (row: { body?: string }) => {
        if (table === "sim_messages" && row.body && handlers.onMessageInsert) {
          handlers.onMessageInsert(row.body);
        }
        if (table === "lead_activities") return { error: null };
        return { error: null };
      };
      return chain;
    },
  };
}

test("approved crm_update_status updates lead locally", async () => {
  let nextStatus = "";
  const result = await executeApprovedSensitiveTool({
    name: "crm_update_status",
    args: { leadId: "lead-1", status: "qualified" },
    organizationId: "org-1",
    actorUserId: "user-1",
    supabase: mockDb({
      lead: { id: "lead-1", status: "new" },
      onLeadUpdate: (s) => {
        nextStatus = s;
      },
    }) as never,
  });
  assert.equal(result.ok, true);
  assert.equal(result.executed, true);
  assert.equal(result.liveMetaSend, false);
  assert.equal(nextStatus, "qualified");
});

test("approved inbox_send_reply writes simulated message only", async () => {
  let body = "";
  const result = await executeApprovedSensitiveTool({
    name: "inbox_send_reply",
    args: { conversationId: "c1", body: "Hello from agent" },
    organizationId: "org-1",
    actorUserId: "user-1",
    supabase: mockDb({
      conv: { id: "c1" },
      onMessageInsert: (b) => {
        body = b;
      },
    }) as never,
  });
  assert.equal(result.ok, true);
  assert.equal(result.executed, true);
  assert.equal(result.liveMetaSend, false);
  assert.match(body, /SIMULATED/);
  assert.match(body, /AI APPROVED/);
  assert.doesNotMatch(body, /live send/i);
});

test("invalid lead status is rejected without update", async () => {
  let updated = false;
  const result = await executeApprovedSensitiveTool({
    name: "crm_update_status",
    args: { leadId: "lead-1", status: "totally_fake" },
    organizationId: "org-1",
    actorUserId: "user-1",
    supabase: mockDb({
      lead: { id: "lead-1", status: "new" },
      onLeadUpdate: () => {
        updated = true;
      },
    }) as never,
  });
  assert.equal(result.ok, false);
  assert.equal(result.executed, false);
  assert.equal(updated, false);
});
