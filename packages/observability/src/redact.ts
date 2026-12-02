const SECRET_KEYS =
  /^(.*_)?(key|secret|token|password|authorization|cookie|dsn|service_role)(_.*)?$/i;

const JWT_LIKE = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g;
const EMAIL_LIKE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

export function redactString(input: string): string {
  return input
    .replace(JWT_LIKE, "[REDACTED_JWT]")
    .replace(EMAIL_LIKE, "[REDACTED_EMAIL]");
}

export function redactValue(value: unknown): unknown {
  if (typeof value === "string") return redactString(value);
  if (Array.isArray(value)) return value.map(redactValue);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SECRET_KEYS.test(key) ? "[REDACTED]" : redactValue(nested);
    }
    return out;
  }
  return value;
}
