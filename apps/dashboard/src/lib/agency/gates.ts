/**
 * Agency management gates.
 * agencyClientsLive on for commercial product; mutations still fail-closed without Supabase.
 */

export type AgencyEnv = Record<string, string | undefined>;

export type AgencyGateStatus = {
  agencyClientsLiveFlag: boolean;
  workspaceAllowed: boolean;
  clientsAllowed: boolean;
  teamAllowed: boolean;
  approvalsAllowed: boolean;
  tasksAllowed: boolean;
  reportsAllowed: boolean;
  brandingAllowed: boolean;
  settingsAllowed: boolean;
  quotasAllowed: boolean;
  supabaseReady: boolean;
  reasons: string[];
};

function truthy(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "approved";
}

export function evaluateAgencyGates(input: {
  agencyClientsLive: boolean;
  supabaseReady: boolean;
  env?: AgencyEnv;
}): AgencyGateStatus {
  const env = input.env ?? {};
  const agencyClientsLiveFlag =
    input.agencyClientsLive || truthy(env.GROWEXA_AGENCY_CLIENTS_LIVE);
  const supabaseReady = input.supabaseReady;

  // Subfeatures follow agencyClientsLive unless explicitly disabled.
  const disabled = (key: string) => {
    const v = env[key]?.trim().toLowerCase();
    return v === "0" || v === "false" || v === "off";
  };

  const workspaceAllowed = agencyClientsLiveFlag;
  const clientsAllowed = agencyClientsLiveFlag;
  const teamAllowed = agencyClientsLiveFlag;
  const approvalsAllowed =
    agencyClientsLiveFlag && !disabled("GROWEXA_AGENCY_APPROVALS_LIVE");
  const tasksAllowed = agencyClientsLiveFlag && !disabled("GROWEXA_AGENCY_TASKS_LIVE");
  const reportsAllowed =
    agencyClientsLiveFlag && !disabled("GROWEXA_AGENCY_REPORTS_LIVE");
  const brandingAllowed =
    agencyClientsLiveFlag && !disabled("GROWEXA_AGENCY_BRANDING_LIVE");
  const settingsAllowed =
    agencyClientsLiveFlag && !disabled("GROWEXA_AGENCY_SETTINGS_LIVE");
  const quotasAllowed = agencyClientsLiveFlag;

  const reasons: string[] = [];
  if (!agencyClientsLiveFlag) {
    reasons.push("agencyClientsLive flag off");
  }
  if (!supabaseReady) {
    reasons.push("supabase unconfigured — fail-closed");
  }
  if (!approvalsAllowed) {
    reasons.push("approvals disabled via GROWEXA_AGENCY_APPROVALS_LIVE");
  }
  if (!tasksAllowed) {
    reasons.push("tasks disabled via GROWEXA_AGENCY_TASKS_LIVE");
  }
  if (!reportsAllowed) {
    reasons.push("reports disabled via GROWEXA_AGENCY_REPORTS_LIVE");
  }
  if (!brandingAllowed) {
    reasons.push("branding disabled via GROWEXA_AGENCY_BRANDING_LIVE");
  }
  if (!settingsAllowed) {
    reasons.push("settings disabled via GROWEXA_AGENCY_SETTINGS_LIVE");
  }

  return {
    agencyClientsLiveFlag,
    workspaceAllowed,
    clientsAllowed,
    teamAllowed,
    approvalsAllowed,
    tasksAllowed,
    reportsAllowed,
    brandingAllowed,
    settingsAllowed,
    quotasAllowed,
    supabaseReady,
    reasons,
  };
}

export function assertAgencyLive(gates: AgencyGateStatus): void {
  if (!gates.agencyClientsLiveFlag) throw new Error("agency_gated");
}

export function assertAgencyDataReady(gates: AgencyGateStatus): void {
  assertAgencyLive(gates);
  if (!gates.supabaseReady) throw new Error("supabase_unconfigured");
}

export function assertClientsAllowed(gates: AgencyGateStatus): void {
  assertAgencyDataReady(gates);
  if (!gates.clientsAllowed) throw new Error("agency_clients_gated");
}

export function assertTeamAllowed(gates: AgencyGateStatus): void {
  assertAgencyDataReady(gates);
  if (!gates.teamAllowed) throw new Error("agency_team_gated");
}

export function assertApprovalsAllowed(gates: AgencyGateStatus): void {
  assertAgencyDataReady(gates);
  if (!gates.approvalsAllowed) throw new Error("agency_approvals_gated");
}

export function assertTasksAllowed(gates: AgencyGateStatus): void {
  assertAgencyDataReady(gates);
  if (!gates.tasksAllowed) throw new Error("agency_tasks_gated");
}

export function assertReportsAllowed(gates: AgencyGateStatus): void {
  assertAgencyDataReady(gates);
  if (!gates.reportsAllowed) throw new Error("agency_reports_gated");
}

export function assertBrandingAllowed(gates: AgencyGateStatus): void {
  assertAgencyDataReady(gates);
  if (!gates.brandingAllowed) throw new Error("agency_branding_gated");
}

export function assertSettingsAllowed(gates: AgencyGateStatus): void {
  assertAgencyDataReady(gates);
  if (!gates.settingsAllowed) throw new Error("agency_settings_gated");
}
