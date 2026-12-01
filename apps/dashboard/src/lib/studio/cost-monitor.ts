import {
  estimateUsageCost,
  monthlySpendAlertUsd,
  monthlyTokenCap,
  type EstimatedCost,
} from "../ai/cost-rates";
import type { EnvMap } from "../ai/openai";
import type { StudioToolId } from "./tools";

export type UsageRow = {
  organizationId: string;
  feature: string;
  inputTokens: number;
  outputTokens: number;
  model: string | null;
  createdAt: string;
};

export type CostMonitorSnapshot = {
  organizationId: string;
  windowStart: string;
  windowEnd: string;
  totalInputTokens: number;
  totalOutputTokens: number;
  byTool: Record<string, { inputTokens: number; outputTokens: number; estimated: EstimatedCost }>;
  estimatedTotal: EstimatedCost;
  tokenCap: number | null;
  tokenCapExceeded: boolean;
  spendAlertUsd: number | null;
  spendAlertTriggered: boolean;
  /** Explicitly not billed invoice data */
  billingKind: "estimated_not_billed";
};

function monthWindow(now = new Date()): { start: string; end: string } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { start: start.toISOString(), end: end.toISOString() };
}

export function buildCostMonitorSnapshot(
  organizationId: string,
  rows: UsageRow[],
  env: EnvMap = process.env,
  now = new Date(),
): CostMonitorSnapshot {
  const { start, end } = monthWindow(now);
  const inWindow = rows.filter(
    (r) =>
      r.organizationId === organizationId &&
      r.createdAt >= start &&
      r.createdAt < end,
  );

  const byTool: CostMonitorSnapshot["byTool"] = {};
  let totalInput = 0;
  let totalOutput = 0;

  for (const row of inWindow) {
    const key = row.feature || "unknown";
    const bucket = byTool[key] ?? {
      inputTokens: 0,
      outputTokens: 0,
      estimated: estimateUsageCost(0, 0, env, row.model ?? undefined),
    };
    bucket.inputTokens += Math.max(0, row.inputTokens);
    bucket.outputTokens += Math.max(0, row.outputTokens);
    bucket.estimated = estimateUsageCost(bucket.inputTokens, bucket.outputTokens, env, row.model ?? undefined);
    byTool[key] = bucket;
    totalInput += Math.max(0, row.inputTokens);
    totalOutput += Math.max(0, row.outputTokens);
  }

  const estimatedTotal = estimateUsageCost(totalInput, totalOutput, env);
  const tokenCap = monthlyTokenCap(env);
  const spendAlertUsd = monthlySpendAlertUsd(env);
  const tokens = totalInput + totalOutput;

  return {
    organizationId,
    windowStart: start,
    windowEnd: end,
    totalInputTokens: totalInput,
    totalOutputTokens: totalOutput,
    byTool,
    estimatedTotal,
    tokenCap,
    tokenCapExceeded: tokenCap != null ? tokens >= tokenCap : false,
    spendAlertUsd,
    spendAlertTriggered: spendAlertUsd != null ? estimatedTotal.totalUsd >= spendAlertUsd : false,
    billingKind: "estimated_not_billed",
  };
}

export function wouldExceedTokenCap(
  snapshot: CostMonitorSnapshot,
  nextInput: number,
  nextOutput: number,
): boolean {
  if (snapshot.tokenCap == null) return false;
  const next = snapshot.totalInputTokens + snapshot.totalOutputTokens + nextInput + nextOutput;
  return next > snapshot.tokenCap;
}

export function studioFeatureKey(tool: StudioToolId): string {
  return `studio_${tool}`;
}
