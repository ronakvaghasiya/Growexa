/**
 * Fail-closed campaign management gates.
 * Live mutations / settlements require explicit flags — never invent campaigns or metrics.
 */

export type CampaignEnv = Record<string, string | undefined>;

export type CampaignGateStatus = {
  /** App FEATURE_FLAGS.campaignsLive (or env override) */
  campaignsLiveFlag: boolean;
  /** Draft / wizard / brief / list mutations */
  managementAllowed: boolean;
  /** Creator invitations */
  invitationsAllowed: boolean;
  /** Application review mutations */
  applicationsAllowed: boolean;
  /** Deliverable + approval workflows */
  deliverablesAllowed: boolean;
  /** Participant messaging */
  communicationAllowed: boolean;
  /** Provider-backed settlements */
  settlementsAllowed: boolean;
  reasons: string[];
};

function truthy(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "approved";
}

export function evaluateCampaignGates(input: {
  campaignsLive: boolean;
  env?: CampaignEnv;
}): CampaignGateStatus {
  const env = input.env ?? process.env;
  const campaignsLiveFlag = input.campaignsLive || truthy(env.GROWEXA_CAMPAIGNS_LIVE);
  const managementAllowed = campaignsLiveFlag;
  const invitationsAllowed =
    campaignsLiveFlag && truthy(env.GROWEXA_CAMPAIGN_INVITATIONS_LIVE);
  const applicationsAllowed =
    campaignsLiveFlag && truthy(env.GROWEXA_CAMPAIGN_APPLICATIONS_LIVE);
  const deliverablesAllowed =
    campaignsLiveFlag && truthy(env.GROWEXA_CAMPAIGN_DELIVERABLES_LIVE);
  const communicationAllowed =
    campaignsLiveFlag && truthy(env.GROWEXA_CAMPAIGN_COMMUNICATION_LIVE);
  const settlementsAllowed =
    campaignsLiveFlag &&
    truthy(env.GROWEXA_CAMPAIGN_SETTLEMENTS_LIVE) &&
    Boolean(env.RAZORPAY_KEY_ID?.trim());

  const reasons: string[] = [];
  if (!campaignsLiveFlag) {
    reasons.push("campaignsLive flag off (MVP-deferred)");
  }
  if (!invitationsAllowed) {
    reasons.push("invitations gated until GROWEXA_CAMPAIGN_INVITATIONS_LIVE");
  }
  if (!applicationsAllowed) {
    reasons.push("applications gated until GROWEXA_CAMPAIGN_APPLICATIONS_LIVE");
  }
  if (!deliverablesAllowed) {
    reasons.push("deliverables gated until GROWEXA_CAMPAIGN_DELIVERABLES_LIVE");
  }
  if (!communicationAllowed) {
    reasons.push("communication gated until GROWEXA_CAMPAIGN_COMMUNICATION_LIVE");
  }
  if (!settlementsAllowed) {
    reasons.push("settlements gated until provider + GROWEXA_CAMPAIGN_SETTLEMENTS_LIVE");
  }

  return {
    campaignsLiveFlag,
    managementAllowed,
    invitationsAllowed,
    applicationsAllowed,
    deliverablesAllowed,
    communicationAllowed,
    settlementsAllowed,
    reasons,
  };
}

export function assertCampaignsLive(gates: CampaignGateStatus): void {
  if (!gates.campaignsLiveFlag) throw new Error("campaigns_gated");
}

export function assertInvitationsAllowed(gates: CampaignGateStatus): void {
  if (!gates.invitationsAllowed) throw new Error("campaign_invitations_gated");
}

export function assertApplicationsAllowed(gates: CampaignGateStatus): void {
  if (!gates.applicationsAllowed) throw new Error("campaign_applications_gated");
}

export function assertDeliverablesAllowed(gates: CampaignGateStatus): void {
  if (!gates.deliverablesAllowed) throw new Error("campaign_deliverables_gated");
}

export function assertCommunicationAllowed(gates: CampaignGateStatus): void {
  if (!gates.communicationAllowed) throw new Error("campaign_communication_gated");
}

export function assertSettlementsAllowed(gates: CampaignGateStatus): void {
  if (!gates.settlementsAllowed) throw new Error("campaign_settlements_gated");
}
