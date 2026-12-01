import { MAX_IG_MESSAGE_LENGTH, validateOutboundText } from "./policy";

const VAR_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
const ALLOWED_VARS = new Set(["username", "first_name", "keyword", "media_id"]);

export type TemplateInput = {
  organizationId: string;
  name: string;
  body: string;
  enabled?: boolean;
};

export type TemplateValidation =
  | { ok: true; name: string; body: string; variables: string[] }
  | { ok: false; errorCode: string; error: string };

export function escapeSubstitution(value: string): string {
  // Escape HTML-ish + control chars; Instagram text is plain — still neutralize markup-looking input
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

export function validateReplyTemplate(input: TemplateInput): TemplateValidation {
  const name = input.name.trim().slice(0, 120);
  const body = input.body.trim();
  if (!name) return { ok: false, errorCode: "name_required", error: "Template name required" };
  if (!input.organizationId) {
    return { ok: false, errorCode: "org_required", error: "organizationId required" };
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
  // Reject bodies that look like secrets
  if (/api[_-]?key|access[_-]?token|meta[_-]?secret|bearer\s+/i.test(body)) {
    return { ok: false, errorCode: "secret_in_template", error: "Secrets not allowed in templates" };
  }
  return { ok: true, name, body, variables };
}

export function renderTemplate(
  body: string,
  vars: Record<string, string>,
): { ok: true; text: string } | { ok: false; errorCode: string; error: string } {
  const rendered = body.replace(VAR_RE, (_full, key: string) => {
    const raw = vars[key] ?? "";
    return escapeSubstitution(String(raw));
  });
  if (rendered.length > MAX_IG_MESSAGE_LENGTH) {
    return { ok: false, errorCode: "message_too_long", error: "Rendered template too long" };
  }
  const check = validateOutboundText(rendered);
  if (!check.allowed) return { ok: false, errorCode: check.errorCode, error: check.error };
  return { ok: true, text: check.normalized! };
}

export function previewTemplate(body: string, vars: Record<string, string>): string {
  const result = renderTemplate(body, vars);
  return result.ok ? result.text : `[preview error: ${result.error}]`;
}
