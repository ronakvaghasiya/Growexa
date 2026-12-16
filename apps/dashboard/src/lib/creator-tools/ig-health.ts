/**
 * Instagram health report scaffolding — schema-backed account + automation signals only.
 * Never invents follower counts, reach, or engagement from Meta Insights.
 */

export type IgHealthAccount = {
  igUserId: string;
  username: string | null;
  status: string;
  scopes: string[];
  tokenExpiresAt: string | null;
};

export type IgHealthEventSummary = {
  total: number;
  byOutcome: Record<string, number>;
  lastAt: string | null;
};

export type IgHealthReport = {
  generatedAt: string;
  connected: boolean;
  accounts: IgHealthAccount[];
  automation: IgHealthEventSummary;
  followerMetrics: null;
  honesty: string[];
};

export function buildIgHealthReport(input: {
  accounts: IgHealthAccount[];
  events: Array<{ outcome: string; createdAt: string }>;
}): IgHealthReport {
  const byOutcome: Record<string, number> = {};
  let lastAt: string | null = null;
  for (const ev of input.events) {
    const key = ev.outcome || "unknown";
    byOutcome[key] = (byOutcome[key] ?? 0) + 1;
    if (!lastAt || ev.createdAt > lastAt) lastAt = ev.createdAt;
  }

  const connected = input.accounts.some((a) => a.status === "connected" || a.status === "active");

  return {
    generatedAt: new Date().toISOString(),
    connected,
    accounts: input.accounts,
    automation: {
      total: input.events.length,
      byOutcome,
      lastAt,
    },
    followerMetrics: null,
    honesty: [
      "Follower / reach / engagement metrics are not invented — Meta Insights stay unavailable until App Review + live credentials.",
      "This report only surfaces connected account rows and local automation event counts.",
      "marketplaceLive and live IG send remain fail-closed.",
    ],
  };
}
