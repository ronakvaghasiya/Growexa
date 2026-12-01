import { validateOutboundText } from "./policy";
import { validateReplyTemplate } from "./templates";

export type AutomationTrigger = "comment_to_dm" | "keyword_dm" | "story_reply";

export type AutomationRule = {
  id: string;
  organizationId: string;
  igAccountId: string | null;
  name: string;
  triggerType: AutomationTrigger;
  keywords: string[];
  conditions: Record<string, unknown>;
  templateId: string | null;
  replyBody: string | null;
  priority: number;
  enabled: boolean;
};

export type RuleValidation =
  | { ok: true; rule: Omit<AutomationRule, "id"> }
  | { ok: false; errorCode: string; error: string };

const TRIGGERS = new Set<AutomationTrigger>(["comment_to_dm", "keyword_dm", "story_reply"]);

export function normalizeKeyword(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 80);
}

export function validateAutomationRule(
  input: Partial<AutomationRule> & { organizationId: string; name: string; triggerType: string },
): RuleValidation {
  const name = input.name.trim().slice(0, 120);
  if (!name) return { ok: false, errorCode: "name_required", error: "Rule name required" };
  if (!TRIGGERS.has(input.triggerType as AutomationTrigger)) {
    return { ok: false, errorCode: "invalid_trigger", error: "Unsupported trigger type" };
  }
  const triggerType = input.triggerType as AutomationTrigger;
  const keywords = (input.keywords ?? [])
    .map(normalizeKeyword)
    .filter(Boolean)
    .slice(0, 50);

  if (triggerType === "keyword_dm" && keywords.length === 0) {
    return { ok: false, errorCode: "keywords_required", error: "Keyword rules need at least one keyword" };
  }

  const replyBody = input.replyBody?.trim() ?? null;
  if (replyBody) {
    const check = validateOutboundText(replyBody);
    if (!check.allowed) return { ok: false, errorCode: check.errorCode, error: check.error };
    const tmpl = validateReplyTemplate({
      organizationId: input.organizationId,
      name: "inline",
      body: replyBody,
    });
    if (!tmpl.ok) return { ok: false, errorCode: tmpl.errorCode, error: tmpl.error };
  }
  if (!replyBody && !input.templateId) {
    return { ok: false, errorCode: "reply_required", error: "templateId or replyBody required" };
  }

  const priority = Number.isFinite(input.priority) ? Math.max(0, Math.min(10000, Number(input.priority))) : 100;

  return {
    ok: true,
    rule: {
      organizationId: input.organizationId,
      igAccountId: input.igAccountId ?? null,
      name,
      triggerType,
      keywords,
      conditions: input.conditions && typeof input.conditions === "object" ? input.conditions : {},
      templateId: input.templateId ?? null,
      replyBody,
      priority,
      enabled: Boolean(input.enabled),
    },
  };
}

/** Deterministic precedence: lower priority number first, then name, then id. */
export function sortRulesByPrecedence(rules: AutomationRule[]): AutomationRule[] {
  return [...rules].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    const byName = a.name.localeCompare(b.name);
    if (byName !== 0) return byName;
    return a.id.localeCompare(b.id);
  });
}

export function matchKeywordRules(
  rules: AutomationRule[],
  messageText: string,
): AutomationRule | null {
  const normalized = normalizeKeyword(messageText);
  const enabled = sortRulesByPrecedence(
    rules.filter((r) => r.enabled && r.triggerType === "keyword_dm"),
  );
  for (const rule of enabled) {
    for (const kw of rule.keywords) {
      if (kw && normalized.includes(kw)) return rule;
    }
  }
  return null;
}

export function selectTriggerRules(
  rules: AutomationRule[],
  trigger: AutomationTrigger,
): AutomationRule[] {
  return sortRulesByPrecedence(rules.filter((r) => r.enabled && r.triggerType === trigger));
}
