export type AiIntent = "high" | "medium" | "low" | "unknown";

export type AiQualificationResult =
  | {
      ok: true;
      intent: AiIntent;
      rationale: string;
      model: string;
      inputTokens: number;
      outputTokens: number;
    }
  | {
      ok: false;
      gated: boolean;
      error: string;
      errorCode: "missing_key" | "timeout" | "refusal" | "invalid_schema" | "provider_error";
    };

export type AiQualificationInput = {
  source?: string | null;
  notes?: string | null;
  nextAction?: string | null;
  /** Redacted contact — never send raw email/phone to provider helpers */
  hasEmail: boolean;
  hasPhone: boolean;
};

const MAX_NOTES = 800;

type EnvMap = Record<string, string | undefined>;

export function isOpenAiConfigured(env: EnvMap = process.env): boolean {
  return Boolean(env.OPENAI_API_KEY && env.OPENAI_API_KEY.trim().length > 0);
}

export function resolveAiModel(env: EnvMap = process.env): string {
  return (env.GROWEXA_AI_MODEL || "gpt-4o-mini").trim().slice(0, 80);
}

/** Strip PII-ish tokens before any model call. */
export function redactForAi(input: AiQualificationInput): {
  source: string;
  notes: string;
  nextAction: string;
  hasEmail: boolean;
  hasPhone: boolean;
} {
  const scrub = (v: string) =>
    v
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
      .replace(/\+?\d[\d\s().-]{7,}\d/g, "[phone]")
      .slice(0, MAX_NOTES);

  return {
    source: scrub(input.source ?? ""),
    notes: scrub(input.notes ?? ""),
    nextAction: scrub(input.nextAction ?? ""),
    hasEmail: input.hasEmail,
    hasPhone: input.hasPhone,
  };
}

function parseIntent(value: unknown): AiIntent | null {
  if (value === "high" || value === "medium" || value === "low" || value === "unknown") {
    return value;
  }
  return null;
}

/**
 * Structured qualification. Without OPENAI_API_KEY → gated failure (no fake scores).
 * When a fetchImpl is injected (tests), runs a bounded JSON schema parse.
 */
export async function qualifyLeadIntent(
  input: AiQualificationInput,
  opts?: {
    env?: EnvMap;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  },
): Promise<AiQualificationResult> {
  const env = opts?.env ?? process.env;
  if (!isOpenAiConfigured(env)) {
    return {
      ok: false,
      gated: true,
      error: "AI qualification gated — OPENAI_API_KEY not configured",
      errorCode: "missing_key",
    };
  }

  const model = resolveAiModel(env);
  const redacted = redactForAi(input);
  const timeoutMs = opts?.timeoutMs ?? 12_000;
  const fetchImpl = opts?.fetchImpl ?? fetch;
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
        temperature: 0,
        max_tokens: 200,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'Classify lead intent for an agency Lead CRM. Return JSON {"intent":"high|medium|low|unknown","rationale":"..."}. No PII. No demographic inference.',
          },
          {
            role: "user",
            content: JSON.stringify(redacted),
          },
        ],
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        gated: false,
        error: `Provider HTTP ${res.status}`,
        errorCode: "provider_error",
      };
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

    const intent = parseIntent((parsed as { intent?: unknown }).intent);
    const rationale =
      typeof (parsed as { rationale?: unknown }).rationale === "string"
        ? String((parsed as { rationale: string }).rationale).slice(0, 400)
        : "";

    if (!intent) {
      return { ok: false, gated: false, error: "Invalid intent schema", errorCode: "invalid_schema" };
    }

    return {
      ok: true,
      intent,
      rationale,
      model,
      inputTokens: json.usage?.prompt_tokens ?? 0,
      outputTokens: json.usage?.completion_tokens ?? 0,
    };
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      gated: false,
      error: aborted ? "Provider timeout" : "Provider error",
      errorCode: aborted ? "timeout" : "provider_error",
    };
  } finally {
    clearTimeout(timer);
  }
}
