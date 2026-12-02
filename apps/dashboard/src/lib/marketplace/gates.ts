/**
 * Fail-closed marketplace gates.
 * Live discovery / applications / payouts require explicit flags — never invent inventory.
 */

export type MarketplaceEnv = Record<string, string | undefined>;

export type MarketplaceGateStatus = {
  /** App FEATURE_FLAGS.marketplaceLive (or env override) */
  marketplaceLiveFlag: boolean;
  /** Settlement / payout provider approved */
  settlementLiveAllowed: boolean;
  /** Campaign applications may mutate */
  applicationsAllowed: boolean;
  /** Directory returns real opted-in profiles */
  discoveryLiveAllowed: boolean;
  reasons: string[];
};

function truthy(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "approved";
}

export function evaluateMarketplaceGates(input: {
  marketplaceLive: boolean;
  env?: MarketplaceEnv;
}): MarketplaceGateStatus {
  const env = input.env ?? process.env;
  const marketplaceLiveFlag = input.marketplaceLive || truthy(env.GROWEXA_MARKETPLACE_LIVE);
  const settlementLiveAllowed =
    marketplaceLiveFlag &&
    truthy(env.GROWEXA_MARKETPLACE_SETTLEMENT_LIVE) &&
    Boolean(env.RAZORPAY_KEY_ID?.trim());
  const applicationsAllowed =
    marketplaceLiveFlag && truthy(env.GROWEXA_MARKETPLACE_APPLICATIONS_LIVE);
  const discoveryLiveAllowed = marketplaceLiveFlag;

  const reasons: string[] = [];
  if (!marketplaceLiveFlag) {
    reasons.push("marketplaceLive flag off (MVP-deferred)");
  }
  if (!applicationsAllowed) {
    reasons.push("campaign applications gated until campaign backend + GROWEXA_MARKETPLACE_APPLICATIONS_LIVE");
  }
  if (!settlementLiveAllowed) {
    reasons.push("settlement/payouts gated until provider + GROWEXA_MARKETPLACE_SETTLEMENT_LIVE");
  }

  return {
    marketplaceLiveFlag,
    settlementLiveAllowed,
    applicationsAllowed,
    discoveryLiveAllowed,
    reasons,
  };
}

export function assertMarketplaceLive(gates: MarketplaceGateStatus): void {
  if (!gates.marketplaceLiveFlag) throw new Error("marketplace_gated");
}

export function assertApplicationsAllowed(gates: MarketplaceGateStatus): void {
  if (!gates.applicationsAllowed) throw new Error("marketplace_applications_gated");
}

export function assertSettlementAllowed(gates: MarketplaceGateStatus): void {
  if (!gates.settlementLiveAllowed) throw new Error("marketplace_settlement_gated");
}
