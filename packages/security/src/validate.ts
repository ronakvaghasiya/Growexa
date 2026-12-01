import { z, type ZodTypeAny } from "zod";

export const DEFAULT_MAX_JSON_BYTES = 32_000;
export const DEFAULT_MAX_WEBHOOK_BYTES = 512_000;

export type ParseBodyOk<T> = { ok: true; value: T; raw: string };
export type ParseBodyErr = { ok: false; error: string; status: number };
export type ParseBodyResult<T> = ParseBodyOk<T> | ParseBodyErr;

/** Safe client-facing validation errors — no schema internals. */
export function safeValidationMessage(issue: z.ZodIssue): string {
  const path = issue.path.length ? issue.path.join(".") : "input";
  if (issue.code === "too_big") return `${path} too large`;
  if (issue.code === "too_small") return `${path} required`;
  if (issue.code === "invalid_type") return `${path} invalid type`;
  if (issue.code === "invalid_string") return `${path} invalid format`;
  return `${path} invalid`;
}

export function parseWithSchema<T extends ZodTypeAny>(
  schema: T,
  raw: unknown,
): { ok: true; value: z.infer<T> } | { ok: false; error: string } {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      error: first ? safeValidationMessage(first) : "invalid input",
    };
  }
  return { ok: true, value: parsed.data };
}

export async function readLimitedBody(
  request: Request,
  maxBytes: number,
): Promise<ParseBodyResult<string>> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    return { ok: false, error: "payload_too_large", status: 413 };
  }
  const raw = await request.text();
  if (raw.length > maxBytes) {
    return { ok: false, error: "payload_too_large", status: 413 };
  }
  return { ok: true, value: raw, raw };
}

export async function parseJsonBody<T extends ZodTypeAny>(
  request: Request,
  schema: T,
  maxBytes = DEFAULT_MAX_JSON_BYTES,
): Promise<ParseBodyResult<z.infer<T>>> {
  const body = await readLimitedBody(request, maxBytes);
  if (!body.ok) return body;

  let json: unknown;
  try {
    json = JSON.parse(body.raw);
  } catch {
    return { ok: false, error: "invalid_json", status: 400 };
  }

  const validated = parseWithSchema(schema, json);
  if (!validated.ok) {
    return { ok: false, error: validated.error, status: 400 };
  }
  return { ok: true, value: validated.value, raw: body.raw };
}

/** Common field helpers for mutation boundaries. */
export const boundedString = (max: number) => z.string().trim().max(max);
export const optionalBoundedString = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal("").transform(() => undefined));
export const emailField = z.string().trim().email().max(320);
