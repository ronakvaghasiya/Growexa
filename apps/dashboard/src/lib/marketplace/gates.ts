/**
 * Fail-closed marketplace gates.
 * Live discovery / applications / payouts require explicit flags — never invent inventory.
 */

export type MarketplaceEnv = Record<string, string | undefined>;

export type MarketplaceGateStatus = {
  /** App FEATURE_FLAGS.marketplaceLive (or env override) */
  marketplaceLiveFlag: boolean;
  /** Batch I — directory/profile reads without claiming live marketplace */
  marketplaceReadsFlag: boolean;
  /** Batch K — local schema catalog writes (not commercial live) */
  localCatalogWritesFlag: boolean;
  /** Settlement / payout provider approved */
  settlementLiveAllowed: boolean;
  /** Campaign applications may mutate (commercial or local draft) */
  applicationsAllowed: boolean;
  /** Local draft applications (no settlement / commercial claim) */
  localApplicationsAllowed: boolean;
  /** Live marketplace actions (publish / apply / settle claims) */
  discoveryLiveAllowed: boolean;
  /** Schema-backed directory reads / honest empties (not create/pay) */
  directoryReadAllowed: boolean;
  /** Profile / services / shortlist persistence (local or commercial live) */
  catalogWriteAllowed: boolean;
  /** Brand shortlist mutations */
  shortlistAllowed: boolean;
  /** Service listing mutations */
  servicesAllowed: boolean;
  reasons: string[];
};

function truthy(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "approved";
}

export function evaluateMarketplaceGates(input: {
  marketplaceLive: boolean;
  marketplaceReads?: boolean;
  localCatalogWrites?: boolean;
  env?: MarketplaceEnv;
}): MarketplaceGateStatus {
  const env = input.env ?? process.env;
  const marketplaceLiveFlag = input.marketplaceLive || truthy(env.GROWEXA_MARKETPLACE_LIVE);
  const marketplaceReadsFlag =
    Boolean(input.marketplaceReads) || truthy(env.GROWEXA_MARKETPLACE_READS_LIVE);
  const localCatalogWritesFlag =
    Boolean(input.localCatalogWrites) || truthy(env.GROWEXA_LOCAL_CATALOG_WRITES);
  const settlementLiveAllowed =
    marketplaceLiveFlag &&
    truthy(env.GROWEXA_MARKETPLACE_SETTLEMENT_LIVE) &&
    Boolean(env.RAZORPAY_KEY_ID?.trim());
  const commercialApplications =
    marketplaceLiveFlag && truthy(env.GROWEXA_MARKETPLACE_APPLICATIONS_LIVE);
  const localApplicationsAllowed = localCatalogWritesFlag;
  const applicationsAllowed = commercialApplications || localApplicationsAllowed;
  const discoveryLiveAllowed = marketplaceLiveFlag;
  const directoryReadAllowed = marketplaceLiveFlag || marketplaceReadsFlag;
  const catalogWriteAllowed = marketplaceLiveFlag || localCatalogWritesFlag;
  const shortlistAllowed = catalogWriteAllowed;
  const servicesAllowed = catalogWriteAllowed;

  const reasons: string[] = [];
  if (!marketplaceLiveFlag) {
    reasons.push("marketplaceLive flag off — Not live — pending provider approval");
  }
  if (!catalogWriteAllowed) {
    reasons.push("catalog writes gated until marketplaceLive or localCatalogWrites");
  }
  if (!commercialApplications && localApplicationsAllowed) {
    reasons.push(
      "applications: local draft path only — commercial apply needs marketplaceLive + GROWEXA_MARKETPLACE_APPLICATIONS_LIVE",
    );
  } else if (!applicationsAllowed) {
    reasons.push(
      "campaign applications gated until campaign backend + GROWEXA_MARKETPLACE_APPLICATIONS_LIVE",
    );
  }
  if (!settlementLiveAllowed) {
    reasons.push("settlement/payouts gated until provider + GROWEXA_MARKETPLACE_SETTLEMENT_LIVE");
  }

  return {
    marketplaceLiveFlag,
    marketplaceReadsFlag,
    localCatalogWritesFlag,
    settlementLiveAllowed,
    applicationsAllowed,
    localApplicationsAllowed,
    discoveryLiveAllowed,
    directoryReadAllowed,
    catalogWriteAllowed,
    shortlistAllowed,
    servicesAllowed,
    reasons,
  };
}

export function assertMarketplaceLive(gates: MarketplaceGateStatus): void {
  if (!gates.catalogWriteAllowed) throw new Error("marketplace_gated");
}

export function assertApplicationsAllowed(gates: MarketplaceGateStatus): void {
  if (!gates.applicationsAllowed) throw new Error("marketplace_applications_gated");
}

export function assertSettlementAllowed(gates: MarketplaceGateStatus): void {
  if (!gates.settlementLiveAllowed) throw new Error("marketplace_settlement_gated");
}
