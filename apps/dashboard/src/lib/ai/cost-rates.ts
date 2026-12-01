/**
 * Dated, configurable AI rate cards for *estimated* cost only (SCRUM-163).
 * Never present as billed invoices. Rates come from env, not hardcoded product claims.
 */

import type { EnvMap } from "./openai";

export type AiRateCard = {
  /** Inclusive start (ISO date YYYY-MM-DD) */
  effectiveFrom: string;
  model: string;
  /** USD per 1M input tokens — estimated */
  inputUsdPer1M: number;
  /** USD per 1M output tokens — estimated */
  outputUsdPer1M: number;
  sourceLabel: string;
};

export type EstimatedCost = {
  kind: "estimated";
  currency: "USD";
  inputUsd: number;
  outputUsd: number;
  totalUsd: number;
  rateCard: AiRateCard;
};

function parsePositive(value: string | undefined, fallback: number): number {
  const n = Number(value ?? "");
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/**
 * Default anchors mirror docs/COST_MODEL.md gpt-4o-mini list prices but remain
 * overridable via env so product code never invents live billed rates.
 */
export function resolveRateCard(env: EnvMap = process.env, model?: string): AiRateCard {
  const resolvedModel = (model || env.GROWEXA_AI_MODEL || "gpt-4o-mini").trim().slice(0, 80);
  return {
    effectiveFrom: (env.GROWEXA_AI_RATE_EFFECTIVE_FROM || "2026-12-01").slice(0, 10),
    model: resolvedModel,
    inputUsdPer1M: parsePositive(env.GROWEXA_AI_INPUT_USD_PER_1M, 0.15),
    outputUsdPer1M: parsePositive(env.GROWEXA_AI_OUTPUT_USD_PER_1M, 0.6),
    sourceLabel: env.GROWEXA_AI_RATE_SOURCE || "env_or_cost_model_anchor",
  };
}

export function estimateUsageCost(
  inputTokens: number,
  outputTokens: number,
  env: EnvMap = process.env,
  model?: string,
): EstimatedCost {
  const rateCard = resolveRateCard(env, model);
  const inputUsd = (Math.max(0, inputTokens) / 1_000_000) * rateCard.inputUsdPer1M;
  const outputUsd = (Math.max(0, outputTokens) / 1_000_000) * rateCard.outputUsdPer1M;
  return {
    kind: "estimated",
    currency: "USD",
    inputUsd,
    outputUsd,
    totalUsd: inputUsd + outputUsd,
    rateCard,
  };
}

export function monthlyTokenCap(env: EnvMap = process.env): number | null {
  const n = Number(env.GROWEXA_AI_MONTHLY_TOKEN_CAP ?? "");
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.floor(n);
}

export function monthlySpendAlertUsd(env: EnvMap = process.env): number | null {
  const n = Number(env.GROWEXA_AI_SPEND_ALERT_USD ?? "");
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}
