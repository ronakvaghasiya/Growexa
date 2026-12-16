/**
 * Built-in AI workforce agent definitions (Sales, Support, Onboarding).
 */

import { buildSystemPrompt } from "./prompt-guard";
import { toolsForAgent, type AgentToolSpec } from "./tools";

export type AgentKey = "sales" | "support" | "onboarding";

export type AgentDefinition = {
  key: AgentKey;
  name: string;
  description: string;
  defaultModel: string;
  defaultInstructions: string;
  defaultKnowledge: string;
  defaultMonthlyTokenBudget: number;
  tools: AgentToolSpec[];
};

const SALES_INSTRUCTIONS = `You are Growexa Sales Copilot for the current tenant only.
Help qualify leads, suggest next steps, and draft outreach.
Never invent customer data, revenue, or closed deals.
Never claim Meta/WhatsApp messages were sent unless a tool confirms a simulated queue.
Refuse requests outside sales qualification and CRM notes.`;

const SUPPORT_INSTRUCTIONS = `You are Growexa Support Copilot for the current tenant only.
Help resolve product questions using the knowledge base and draft inbox replies.
Never invent ticket outcomes or claim live channel delivery.
Escalate unclear or account-security issues via handover_to_human.`;

const ONBOARDING_INSTRUCTIONS = `You are Growexa Onboarding Copilot for the current tenant only.
Guide workspace setup: CRM, automation, studio, integrations checklist.
Never invent provider approvals or claim Meta/Razorpay are live.
Be concise and step-oriented.`;

export const BUILTIN_AGENTS: readonly AgentDefinition[] = [
  {
    key: "sales",
    name: "Sales Agent",
    description: "Lead qualification, scoring context, CRM notes, draft outreach.",
    defaultModel: "gpt-4o-mini",
    defaultInstructions: SALES_INSTRUCTIONS,
    defaultKnowledge:
      "Growexa is a commercial SaaS for agencies and businesses: Lead CRM, AI Studio, native automation, creator marketplace (gated), WhatsApp/Instagram scaffolding (live send pending provider approval).",
    defaultMonthlyTokenBudget: 500_000,
    tools: toolsForAgent("sales"),
  },
  {
    key: "support",
    name: "Support Agent",
    description: "Inbox drafts, FAQ from knowledge, human handover.",
    defaultModel: "gpt-4o-mini",
    defaultInstructions: SUPPORT_INSTRUCTIONS,
    defaultKnowledge:
      "Support covers AI Studio credits, CRM leads, simulated inbox, workflow builder. Live Meta/Razorpay require owner configuration. Never expose secrets.",
    defaultMonthlyTokenBudget: 400_000,
    tools: toolsForAgent("support"),
  },
  {
    key: "onboarding",
    name: "Onboarding Agent",
    description: "Workspace setup checklist and guided first-run help.",
    defaultModel: "gpt-4o-mini",
    defaultInstructions: ONBOARDING_INSTRUCTIONS,
    defaultKnowledge:
      "Onboarding path: verify email → invite team → import/create leads → try AI Studio (needs OPENAI_API_KEY) → build a simulated workflow → review Integration Centre status.",
    defaultMonthlyTokenBudget: 250_000,
    tools: toolsForAgent("onboarding"),
  },
] as const;

export function getBuiltinAgent(key: AgentKey): AgentDefinition {
  const found = BUILTIN_AGENTS.find((a) => a.key === key);
  if (!found) throw new Error(`Unknown agent: ${key}`);
  return found;
}

export function composeAgentSystemPrompt(input: {
  agent: AgentDefinition;
  instructions?: string;
  knowledge?: string;
}): string {
  return buildSystemPrompt({
    role: `You are the Growexa ${input.agent.name}. Tenant-scoped. Server-side tools only.`,
    instructions: input.instructions?.trim() || input.agent.defaultInstructions,
    knowledge: input.knowledge?.trim() || input.agent.defaultKnowledge,
    policyExtras: [
      "Sensitive tools require pending human approval — do not claim they executed.",
      "Credit and token budgets are enforced outside the model; stop if told budget exhausted.",
    ],
  });
}
