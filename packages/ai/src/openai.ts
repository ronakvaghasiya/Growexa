/**
 * Server-only OpenAI adapter for Growexa.
 * Structured outputs, tool calling, streaming helpers, retries, redaction.
 * Without OPENAI_API_KEY → gated failure (never invent completions).
 */

import { fenceUntrusted, redactPii, sanitizeUserContent } from "./prompt-guard";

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
  rawContent?: string;
};

export type AiErrorCode =
  | "missing_key"
  | "timeout"
  | "refusal"
  | "invalid_schema"
  | "provider_error"
  | "token_cap"
  | "retries_exhausted"
  | "rate_limited"
  | "tool_loop";

export type AiChatFailure = {
  ok: false;
  gated: boolean;
  error: string;
  errorCode: AiErrorCode;
};

export type AiChatResult<T> = AiChatSuccess<T> | AiChatFailure;

export type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  name?: string;
  tool_call_id?: string;
  /** Required on assistant turns that invoke tools (OpenAI multi-step tool protocol). */
  tool_calls?: {
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }[];
};

export type ToolDefinition = {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

export type ToolCall = {
  id: string;
  name: string;
  arguments: string;
};

export type StructuredChatRequest = {
  system: string;
  user: string;
  maxOutputTokens?: number;
  temperature?: number;
  maxRetries?: number;
};

export type ToolChatRequest = {
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  toolChoice?: "auto" | "none" | { type: "function"; function: { name: string } };
  maxOutputTokens?: number;
  temperature?: number;
  maxRetries?: number;
  /** Force JSON object response (no tools). */
  jsonMode?: boolean;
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

export function redactText(input: string, maxLen = HARD_MAX_INPUT_CHARS): string {
  return redactPii(input, maxLen);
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

type ProviderOpts = {
  env?: EnvMap;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  model?: string;
  maxRetries?: number;
};

async function callChatCompletions(
  body: Record<string, unknown>,
  opts?: ProviderOpts,
): Promise<
  | {
      ok: true;
      json: {
        choices?: {
          message?: {
            content?: string | null;
            refusal?: string;
            tool_calls?: {
              id: string;
              type: string;
              function: { name: string; arguments: string };
            }[];
          };
          finish_reason?: string;
          delta?: { content?: string };
        }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      usage: AiUsage;
    }
  | AiChatFailure
> {
  const env = opts?.env ?? process.env;
  if (!isOpenAiConfigured(env)) {
    return {
      ok: false,
      gated: true,
      error: "AI gated — OPENAI_API_KEY not configured",
      errorCode: "missing_key",
    };
  }

  const model = (opts?.model ?? resolveAiModel(env)).slice(0, 80);
  const maxRetries = Math.max(0, Math.min(opts?.maxRetries ?? DEFAULT_RETRIES, 3));
  const timeoutMs = opts?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const fetchImpl = opts?.fetchImpl ?? fetch;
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
        body: JSON.stringify({ ...body, model }),
      });

      if (!res.ok) {
        const code: AiErrorCode = res.status === 429 ? "rate_limited" : "provider_error";
        lastFailure = {
          ok: false,
          gated: false,
          error: `Provider HTTP ${res.status}`,
          errorCode: code,
        };
        if (isRetryableStatus(res.status) && attempt < maxRetries) {
          await sleep(200 * (attempt + 1));
          continue;
        }
        return lastFailure;
      }

      const json = (await res.json()) as {
        choices?: {
          message?: {
            content?: string | null;
            refusal?: string;
            tool_calls?: {
              id: string;
              type: string;
              function: { name: string; arguments: string };
            }[];
          };
          finish_reason?: string;
        }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };

      return {
        ok: true,
        json,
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
        await sleep(200 * (attempt + 1));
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

/**
 * Structured JSON chat completion. Without OPENAI_API_KEY → gated failure.
 */
export async function structuredChat<T>(
  request: StructuredChatRequest,
  parse: (raw: unknown) => T | null,
  opts?: ProviderOpts,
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

  const maxTokens = resolveMaxOutputTokens(request.maxOutputTokens, env);
  const maxRetries = Math.max(0, Math.min(request.maxRetries ?? DEFAULT_RETRIES, 3));
  const system = redactText(request.system, 4_000);
  const user = sanitizeUserContent(request.user, HARD_MAX_INPUT_CHARS);
  if (system.length + user.length > HARD_MAX_INPUT_CHARS + 4_000) {
    return {
      ok: false,
      gated: false,
      error: "Input exceeds token safety cap",
      errorCode: "token_cap",
    };
  }

  const result = await callChatCompletions(
    {
      temperature: request.temperature ?? 0.4,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: fenceUntrusted("user", user) },
      ],
    },
    { ...opts, maxRetries },
  );

  if (!result.ok) return result;

  const refusal = result.json.choices?.[0]?.message?.refusal;
  if (refusal) {
    return { ok: false, gated: false, error: "Model refused", errorCode: "refusal" };
  }

  const content = result.json.choices?.[0]?.message?.content;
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

  return { ok: true, data, usage: result.usage, rawContent: content };
}

export type ToolChatSuccess = {
  ok: true;
  content: string | null;
  toolCalls: ToolCall[];
  usage: AiUsage;
  finishReason: string | null;
};

/**
 * Chat with optional tool calling. Server-side only.
 */
export async function toolChat(
  request: ToolChatRequest,
  opts?: ProviderOpts,
): Promise<ToolChatSuccess | AiChatFailure> {
  const env = opts?.env ?? process.env;
  if (!isOpenAiConfigured(env)) {
    return {
      ok: false,
      gated: true,
      error: "AI gated — OPENAI_API_KEY not configured",
      errorCode: "missing_key",
    };
  }

  const maxTokens = resolveMaxOutputTokens(request.maxOutputTokens, env);
  const messages = request.messages.map((m) => {
    if (m.role === "user") {
      return { ...m, content: fenceUntrusted("user", m.content) };
    }
    if (m.role === "system") {
      return { ...m, content: redactText(m.content, 8_000) };
    }
    if (m.role === "assistant" && m.tool_calls?.length) {
      return {
        role: "assistant" as const,
        content: m.content ? redactText(m.content, HARD_MAX_INPUT_CHARS) : null,
        tool_calls: m.tool_calls,
      };
    }
    if (m.role === "tool") {
      return {
        role: "tool" as const,
        tool_call_id: m.tool_call_id,
        content: redactText(m.content, HARD_MAX_INPUT_CHARS),
      };
    }
    return { ...m, content: redactText(m.content, HARD_MAX_INPUT_CHARS) };
  });

  const body: Record<string, unknown> = {
    temperature: request.temperature ?? 0.3,
    max_tokens: maxTokens,
    messages,
  };
  if (request.jsonMode) {
    body.response_format = { type: "json_object" };
  }
  if (request.tools?.length) {
    body.tools = request.tools;
    body.tool_choice = request.toolChoice ?? "auto";
  }

  const maxRetries = Math.max(0, Math.min(request.maxRetries ?? DEFAULT_RETRIES, 3));
  const result = await callChatCompletions(body, { ...opts, maxRetries });
  if (!result.ok) return result;

  const msg = result.json.choices?.[0]?.message;
  if (msg?.refusal) {
    return { ok: false, gated: false, error: "Model refused", errorCode: "refusal" };
  }

  const toolCalls: ToolCall[] = (msg?.tool_calls ?? []).map((tc) => ({
    id: tc.id,
    name: tc.function.name,
    arguments: tc.function.arguments,
  }));

  return {
    ok: true,
    content: msg?.content ?? null,
    toolCalls,
    usage: result.usage,
    finishReason: result.json.choices?.[0]?.finish_reason ?? null,
  };
}

export type StreamChunk =
  | { type: "delta"; text: string }
  | { type: "done"; usage: AiUsage | null }
  | { type: "error"; error: string; errorCode: AiErrorCode; gated: boolean };

/**
 * SSE streaming chat. Yields text deltas. Gated when key missing.
 */
export async function* streamChat(
  request: { system: string; user: string; maxOutputTokens?: number; temperature?: number },
  opts?: ProviderOpts,
): AsyncGenerator<StreamChunk> {
  const env = opts?.env ?? process.env;
  if (!isOpenAiConfigured(env)) {
    yield {
      type: "error",
      error: "AI gated — OPENAI_API_KEY not configured",
      errorCode: "missing_key",
      gated: true,
    };
    return;
  }

  const model = opts?.model ?? resolveAiModel(env);
  const maxTokens = resolveMaxOutputTokens(request.maxOutputTokens, env);
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const timeoutMs = opts?.timeoutMs ?? 60_000;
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
        stream: true,
        temperature: request.temperature ?? 0.4,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: redactText(request.system, 4_000) },
          { role: "user", content: fenceUntrusted("user", request.user) },
        ],
      }),
    });

    if (!res.ok || !res.body) {
      yield {
        type: "error",
        error: `Provider HTTP ${res.status}`,
        errorCode: res.status === 429 ? "rate_limited" : "provider_error",
        gated: false,
      };
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let usage: AiUsage | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") {
          yield { type: "done", usage };
          return;
        }
        try {
          const json = JSON.parse(payload) as {
            choices?: { delta?: { content?: string } }[];
            usage?: { prompt_tokens?: number; completion_tokens?: number };
          };
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) yield { type: "delta", text: delta };
          if (json.usage) {
            usage = {
              model,
              inputTokens: json.usage.prompt_tokens ?? 0,
              outputTokens: json.usage.completion_tokens ?? 0,
            };
          }
        } catch {
          // skip malformed SSE lines
        }
      }
    }
    yield { type: "done", usage };
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    yield {
      type: "error",
      error: aborted ? "Provider timeout" : "Provider error",
      errorCode: aborted ? "timeout" : "provider_error",
      gated: false,
    };
  } finally {
    clearTimeout(timer);
  }
}
