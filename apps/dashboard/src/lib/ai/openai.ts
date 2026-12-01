/**
 * Server-only OpenAI adapter (SCRUM-150 / T-126).
 * Configurable model, structured JSON, timeouts, bounded retries, token caps, redaction.
 * No hardcoded provider prices or keys.
 */

export type EnvMap = Record<string, string | undefined>;

export type AiUsage = {
  model: string;
  inputTokens: number;
  outputTokens: number;
};

export type AiChatSuccess<T> = {
  ok: true;
  data: T;
  usage: AiUsage;
};

export type AiChatFailure = {
  ok: false;
  gated: boolean;
  error: string;
  errorCode:
    | "missing_key"
    | "timeout"
    | "refusal"
    | "invalid_schema"
    | "provider_error"
    | "token_cap"
    | "retries_exhausted";
};

export type AiChatResult<T> = AiChatSuccess<T> | AiChatFailure;

export type StructuredChatRequest = {
  system: string;
  user: string;
  /** Max completion tokens — hard capped against env/default */
  maxOutputTokens?: number;
  temperature?: number;
  /** Bounded retries for transient provider failures (default 2) */
  maxRetries?: number;
};

const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_MAX_OUTPUT = 1_200;
const HARD_MAX_OUTPUT = 4_000;
const HARD_MAX_INPUT_CHARS = 12_000;
const DEFAULT_RETRIES = 2;

export function isOpenAiConfigured(env: EnvMap = process.env): boolean {
  return Boolean(env.OPENAI_API_KEY && env.OPENAI_API_KEY.trim().length > 0);
}

export function resolveAiModel(env: EnvMap = process.env): string {
  return (env.GROWEXA_AI_MODEL || "gpt-4o-mini").trim().slice(0, 80);
}

export function resolveMaxOutputTokens(
  requested: number | undefined,
  env: EnvMap = process.env,
): number {
  const envCap = Number(env.GROWEXA_AI_MAX_OUTPUT_TOKENS ?? "");
  const configuredCap =
    Number.isFinite(envCap) && envCap > 0 ? Math.min(envCap, HARD_MAX_OUTPUT) : DEFAULT_MAX_OUTPUT;
  const want = requested ?? configuredCap;
  return Math.max(1, Math.min(want, configuredCap, HARD_MAX_OUTPUT));
}

/** Strip email/phone-like tokens and bound length before model calls. */
export function redactText(input: string, maxLen = HARD_MAX_INPUT_CHARS): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[phone]")
    .slice(0, maxLen);
}

export function redactRecord<T extends Record<string, unknown>>(input: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (typeof v === "string") out[k] = redactText(v);
    else if (v && typeof v === "object" && !Array.isArray(v)) {
      out[k] = redactRecord(v as Record<string, unknown>);
    } else out[k] = v;
  }
  return out as T;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

/**
 * Structured JSON chat completion. Without OPENAI_API_KEY → gated failure (no fake outputs).
 */
export async function structuredChat<T>(
  request: StructuredChatRequest,
  parse: (raw: unknown) => T | null,
  opts?: {
    env?: EnvMap;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  },
): Promise<AiChatResult<T>> {
  const env = opts?.env ?? process.env;
  if (!isOpenAiConfigured(env)) {
    return {
      ok: false,
      gated: true,
      error: "AI gated — OPENAI_API_KEY not configured",
      errorCode: "missing_key",
    };
  }

  const model = resolveAiModel(env);
  const maxTokens = resolveMaxOutputTokens(request.maxOutputTokens, env);
  const maxRetries = Math.max(0, Math.min(request.maxRetries ?? DEFAULT_RETRIES, 3));
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchImpl = opts?.fetchImpl ?? fetch;

  const system = redactText(request.system, 4_000);
  const user = redactText(request.user, HARD_MAX_INPUT_CHARS);
  if (system.length + user.length > HARD_MAX_INPUT_CHARS + 4_000) {
    return {
      ok: false,
      gated: false,
      error: "Input exceeds token safety cap",
      errorCode: "token_cap",
    };
  }

  let lastFailure: AiChatFailure | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: request.temperature ?? 0.4,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });

      if (!res.ok) {
        lastFailure = {
          ok: false,
          gated: false,
          error: `Provider HTTP ${res.status}`,
          errorCode: "provider_error",
        };
        if (isRetryableStatus(res.status) && attempt < maxRetries) {
          await sleep(150 * (attempt + 1));
          continue;
        }
        return lastFailure;
      }

      const json = (await res.json()) as {
        choices?: { message?: { content?: string; refusal?: string } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };

      const refusal = json.choices?.[0]?.message?.refusal;
      if (refusal) {
        return { ok: false, gated: false, error: "Model refused", errorCode: "refusal" };
      }

      const content = json.choices?.[0]?.message?.content;
      if (!content) {
        return { ok: false, gated: false, error: "Empty model content", errorCode: "invalid_schema" };
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(content);
      } catch {
        return { ok: false, gated: false, error: "Non-JSON model content", errorCode: "invalid_schema" };
      }

      const data = parse(parsed);
      if (data == null) {
        return { ok: false, gated: false, error: "Invalid output schema", errorCode: "invalid_schema" };
      }

      return {
        ok: true,
        data,
        usage: {
          model,
          inputTokens: json.usage?.prompt_tokens ?? 0,
          outputTokens: json.usage?.completion_tokens ?? 0,
        },
      };
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      lastFailure = {
        ok: false,
        gated: false,
        error: aborted ? "Provider timeout" : "Provider error",
        errorCode: aborted ? "timeout" : "provider_error",
      };
      if (!aborted && attempt < maxRetries) {
        await sleep(150 * (attempt + 1));
        continue;
      }
      return lastFailure;
    } finally {
      clearTimeout(timer);
    }
  }

  return (
    lastFailure ?? {
      ok: false,
      gated: false,
      error: "Retries exhausted",
      errorCode: "retries_exhausted",
    }
  );
}
