/**
 * Tenant-scoped AI agent tool catalog.
 * Sensitive tools require human approval before execution.
 */

export type ToolSensitivity = "safe" | "sensitive";

export type AgentToolSpec = {
  name: string;
  description: string;
  sensitivity: ToolSensitivity;
  parameters: Record<string, unknown>;
  /** Which agents may use this tool */
  agents: ReadonlyArray<"sales" | "support" | "onboarding">;
};

export const AGENT_TOOL_CATALOG: readonly AgentToolSpec[] = [
  {
    name: "crm_lookup_lead",
    description: "Look up a lead by email or phone within the current organization.",
    sensitivity: "safe",
    agents: ["sales", "support", "onboarding"],
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Email, phone, or name fragment" },
      },
      required: ["query"],
    },
  },
  {
    name: "crm_score_lead",
    description: "Return the stored lead score and stage for a lead id.",
    sensitivity: "safe",
    agents: ["sales"],
    parameters: {
      type: "object",
      properties: {
        leadId: { type: "string" },
      },
      required: ["leadId"],
    },
  },
  {
    name: "crm_add_note",
    description: "Append an internal note to a lead. Does not message the customer.",
    sensitivity: "safe",
    agents: ["sales", "support", "onboarding"],
    parameters: {
      type: "object",
      properties: {
        leadId: { type: "string" },
        note: { type: "string" },
      },
      required: ["leadId", "note"],
    },
  },
  {
    name: "inbox_draft_reply",
    description: "Draft a reply for a simulated inbox conversation. Does not send live Meta/WA.",
    sensitivity: "safe",
    agents: ["sales", "support"],
    parameters: {
      type: "object",
      properties: {
        conversationId: { type: "string" },
        draft: { type: "string" },
      },
      required: ["conversationId", "draft"],
    },
  },
  {
    name: "onboarding_checklist",
    description: "Return the tenant onboarding checklist progress.",
    sensitivity: "safe",
    agents: ["onboarding"],
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "knowledge_search",
    description: "Search the agent knowledge base for relevant snippets.",
    sensitivity: "safe",
    agents: ["sales", "support", "onboarding"],
    parameters: {
      type: "object",
      properties: {
        query: { type: "string" },
      },
      required: ["query"],
    },
  },
  {
    name: "crm_update_status",
    description: "Update lead pipeline status. Requires human approval.",
    sensitivity: "sensitive",
    agents: ["sales"],
    parameters: {
      type: "object",
      properties: {
        leadId: { type: "string" },
        status: { type: "string" },
      },
      required: ["leadId", "status"],
    },
  },
  {
    name: "inbox_send_reply",
    description:
      "Queue a simulated outbound reply. Never sends live Meta/WhatsApp. Requires human approval.",
    sensitivity: "sensitive",
    agents: ["sales", "support"],
    parameters: {
      type: "object",
      properties: {
        conversationId: { type: "string" },
        body: { type: "string" },
      },
      required: ["conversationId", "body"],
    },
  },
  {
    name: "handover_to_human",
    description: "Mark a conversation for human handover.",
    sensitivity: "safe",
    agents: ["sales", "support", "onboarding"],
    parameters: {
      type: "object",
      properties: {
        conversationId: { type: "string" },
        reason: { type: "string" },
      },
      required: ["reason"],
    },
  },
] as const;

export function toolsForAgent(
  agentKey: "sales" | "support" | "onboarding",
  enabledNames?: string[],
): AgentToolSpec[] {
  return AGENT_TOOL_CATALOG.filter((t) => {
    if (!t.agents.includes(agentKey)) return false;
    if (enabledNames && enabledNames.length > 0 && !enabledNames.includes(t.name)) return false;
    return true;
  });
}

export function toOpenAiTools(specs: AgentToolSpec[]) {
  return specs.map((t) => ({
    type: "function" as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));
}

export function isSensitiveTool(name: string): boolean {
  return AGENT_TOOL_CATALOG.find((t) => t.name === name)?.sensitivity === "sensitive";
}
