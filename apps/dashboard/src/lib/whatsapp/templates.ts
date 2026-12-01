import { MAX_WA_MESSAGE_LENGTH, validateOutboundText } from "./policy";
import type { WaMessageCategory } from "./rates";

const VAR_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
const ALLOWED_VARS = new Set(["name", "first_name", "order_id", "code", "date", "amount"]);

export type WaTemplateStatus = "pending" | "approved" | "rejected" | "paused" | "disabled";

export type WaTemplate = {
  id: string;
  organizationId: string;
  name: string;
  language: string;
  category: WaMessageCategory;
  body: string;
  variables: string[];
  providerStatus: WaTemplateStatus;
  enabled: boolean;
};

export type TemplateInput = {
  organizationId: string;
  name: string;
  language?: string;
  category?: string;
  body: string;
  providerStatus?: WaTemplateStatus;
  enabled?: boolean;
};

export type TemplateValidation =
  | {
      ok: true;
      name: string;
      language: string;
      category: WaMessageCategory;
      body: string;
      variables: string[];
      providerStatus: WaTemplateStatus;
      enabled: boolean;
    }
  | { ok: false; errorCode: string; error: string };

const CATEGORIES = new Set<WaMessageCategory>([
  "marketing",
  "utility",
  "authentication",
  "service",
]);

export function escapeSubstitution(value: string): string {
  let out = "";
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) continue;
    if (ch === "&") out += "&amp;";
    else if (ch === "<") out += "&lt;";
    else if (ch === ">") out += "&gt;";
    else if (ch === '"') out += "&quot;";
    else if (ch === "'") out += "&#39;";
    else out += ch;
  }
  return out;
}

export function extractTemplateVariables(body: string): string[] {
  const found = new Set<string>();
  for (const match of body.matchAll(VAR_RE)) {
    if (match[1]) found.add(match[1]);
  }
  return [...found];
}

export function validateWaTemplate(input: TemplateInput): TemplateValidation {
  const name = input.name.trim().toLowerCase().replace(/\s+/g, "_").slice(0, 120);
  const body = input.body.trim();
  const language = (input.language ?? "en").trim().slice(0, 16) || "en";
  const categoryRaw = (input.category ?? "utility") as WaMessageCategory;
  if (!name) return { ok: false, errorCode: "name_required", error: "Template name required" };
  if (!input.organizationId) {
    return { ok: false, errorCode: "org_required", error: "organizationId required" };
  }
  if (!CATEGORIES.has(categoryRaw)) {
    return { ok: false, errorCode: "invalid_category", error: "Invalid template category" };
  }
  const textCheck = validateOutboundText(body);
  if (!textCheck.allowed) {
    return { ok: false, errorCode: textCheck.errorCode, error: textCheck.error };
  }
  const variables = extractTemplateVariables(body);
  for (const v of variables) {
    if (!ALLOWED_VARS.has(v)) {
      return { ok: false, errorCode: "invalid_variable", error: `Variable not allowed: ${v}` };
    }
  }
  if (/api[_-]?key|access[_-]?token|meta[_-]?secret|bearer\s+/i.test(body)) {
    return { ok: false, errorCode: "secret_in_template", error: "Secrets not allowed in templates" };
  }
  const providerStatus = input.providerStatus ?? "pending";
  const enabled = Boolean(input.enabled) && providerStatus === "approved";
  return {
    ok: true,
    name,
    language,
    category: categoryRaw,
    body,
    variables,
    providerStatus,
    enabled,
  };
}

export function renderTemplate(
  body: string,
  vars: Record<string, string>,
): { ok: true; text: string } | { ok: false; errorCode: string; error: string } {
  const required = extractTemplateVariables(body);
  for (const key of required) {
    if (vars[key] == null || String(vars[key]).trim() === "") {
      return { ok: false, errorCode: "missing_substitution", error: `Missing variable: ${key}` };
    }
  }
  const rendered = body.replace(VAR_RE, (_full, key: string) => {
    return escapeSubstitution(String(vars[key] ?? ""));
  });
  if (rendered.length > MAX_WA_MESSAGE_LENGTH) {
    return { ok: false, errorCode: "message_too_long", error: "Rendered template too long" };
  }
  const check = validateOutboundText(rendered);
  if (!check.allowed) return { ok: false, errorCode: check.errorCode, error: check.error };
  return { ok: true, text: check.normalized! };
}

/** Only approved + enabled templates may be sent. */
export function assertTemplateSendable(
  template: Pick<WaTemplate, "providerStatus" | "enabled">,
): { ok: true } | { ok: false; errorCode: string; error: string } {
  if (template.providerStatus !== "approved") {
    return { ok: false, errorCode: "template_not_approved", error: "Template not approved by provider" };
  }
  if (!template.enabled) {
    return { ok: false, errorCode: "template_disabled", error: "Template disabled" };
  }
  return { ok: true };
}

export function syncProviderStatus(
  current: WaTemplateStatus,
  providerReported: WaTemplateStatus,
): WaTemplateStatus {
  return providerReported || current;
}
