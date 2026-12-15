/**
 * Getting Started checklist — completion derived from real workspace facts only.
 * Never mark items complete from dummy / fabricated counters.
 */

export type ChecklistOrgType =
  | "agency"
  | "business"
  | "brand"
  | "creator"
  | "media_partner"
  | "platform_admin";

export type ChecklistItemId =
  | "complete_profile"
  | "explore_overview"
  | "create_first_lead"
  | "link_client"
  | "open_pipeline"
  | "schedule_follow_up"
  | "visit_automation"
  | "visit_studio"
  | "visit_brand_home"
  | "visit_media_home"
  | "review_integrations"
  | "start_tour"
  | "open_help"
  | "submit_feedback"
  | "review_users"
  | "review_orgs"
  | "review_provider_checklist";

export type ChecklistItemDef = {
  id: ChecklistItemId;
  title: string;
  description: string;
  href: string;
  orgTypes: ChecklistOrgType[];
  /** When true, item only appears if the named capability is live */
  requiresLive?: "leadCrm" | "agencyClients" | "aiStudio" | "marketplace" | "regionalMedia";
};

export type ChecklistFacts = {
  hasDisplayName: boolean;
  welcomeSeen: boolean;
  tourStartedOrDone: boolean;
  leadCount: number | null;
  clientLinkCount: number | null;
  followUpCount: number | null;
  hasVisitedAutomation: boolean;
  hasVisitedStudio: boolean;
  hasVisitedBrandHome: boolean;
  hasVisitedMediaHome: boolean;
  hasVisitedIntegrations: boolean;
  hasOpenedHelp: boolean;
  hasSubmittedFeedback: boolean;
  hasVisitedAdminUsers: boolean;
  hasVisitedAdminOrgs: boolean;
  hasVisitedProviderChecklist: boolean;
  flags: {
    leadCrmLive: boolean;
    agencyClientsLive: boolean;
    aiStudioLive: boolean;
    marketplaceLive: boolean;
    regionalMediaLive: boolean;
  };
};

export type ChecklistItemState = ChecklistItemDef & {
  complete: boolean;
  /** When completion cannot be verified (query failed), stay incomplete — never invent */
  evidenceUnavailable: boolean;
};

export const CHECKLIST_CATALOG: ChecklistItemDef[] = [
  {
    id: "complete_profile",
    title: "Add your display name",
    description: "Shown in the workspace header and teammate invites.",
    href: "/app/settings/profile",
    orgTypes: ["agency", "business", "brand", "creator", "media_partner"],
  },
  {
    id: "explore_overview",
    title: "Open your workspace overview",
    description: "Confirm the home surface for your role.",
    href: "/app",
    orgTypes: ["agency", "business", "brand", "creator", "media_partner"],
  },
  {
    id: "create_first_lead",
    title: "Create your first lead",
    description: "Real CRM row in your tenant — empty until you add one.",
    href: "/app/leads/new",
    orgTypes: ["agency", "business"],
    requiresLive: "leadCrm",
  },
  {
    id: "open_pipeline",
    title: "Review the pipeline board",
    description: "Stages reflect actual lead statuses only.",
    href: "/app/pipeline",
    orgTypes: ["agency", "business"],
    requiresLive: "leadCrm",
  },
  {
    id: "schedule_follow_up",
    title: "Schedule a follow-up",
    description: "Persisted follow-up tied to a lead.",
    href: "/app/follow-ups",
    orgTypes: ["agency", "business"],
    requiresLive: "leadCrm",
  },
  {
    id: "link_client",
    title: "Link a client workspace",
    description: "Explicit agency↔client grant — not a fabricated roster.",
    href: "/app/clients",
    orgTypes: ["agency"],
    requiresLive: "agencyClients",
  },
  {
    id: "visit_automation",
    title: "Review automation gates",
    description: "Instagram / WhatsApp stay fail-closed until provider approval.",
    href: "/app/automation",
    orgTypes: ["agency", "business"],
  },
  {
    id: "visit_studio",
    title: "Open AI Studio",
    description: "Generation stays unavailable until the AI provider is configured.",
    href: "/app/creator/studio",
    orgTypes: ["creator"],
    requiresLive: "aiStudio",
  },
  {
    id: "visit_brand_home",
    title: "Open brand overview",
    description: "Campaign and discovery modules stay gated until live.",
    href: "/app/brand",
    orgTypes: ["brand"],
  },
  {
    id: "visit_media_home",
    title: "Open media pages",
    description: "Regional media directory stays Unavailable until approved.",
    href: "/app/media",
    orgTypes: ["media_partner", "agency", "business"],
    requiresLive: "regionalMedia",
  },
  {
    id: "review_integrations",
    title: "Check provider checklist",
    description: "Honest Live / Pending / Not live — never invent approvals.",
    href: "/app/settings/integrations",
    orgTypes: ["agency", "business", "brand", "creator", "media_partner"],
  },
  {
    id: "start_tour",
    title: "Take the quick tour",
    description: "Optional spotlight walkthrough of permitted chrome.",
    href: "/app/help?topic=tour",
    orgTypes: ["agency", "business", "brand", "creator", "media_partner", "platform_admin"],
  },
  {
    id: "open_help",
    title: "Browse the Help Centre",
    description: "Searchable docs grounded in shipped product behavior.",
    href: "/app/help",
    orgTypes: ["agency", "business", "brand", "creator", "media_partner", "platform_admin"],
  },
  {
    id: "submit_feedback",
    title: "Send product feedback",
    description: "Stored with consent — not published as a case study.",
    href: "/app/help?tab=feedback",
    orgTypes: ["agency", "business", "brand", "creator", "media_partner", "platform_admin"],
  },
  {
    id: "review_users",
    title: "Review users",
    description: "Activation list from real profiles.",
    href: "/admin/users",
    orgTypes: ["platform_admin"],
  },
  {
    id: "review_orgs",
    title: "Review organizations",
    description: "Tenant roster from real organizations.",
    href: "/admin/orgs",
    orgTypes: ["platform_admin"],
  },
  {
    id: "review_provider_checklist",
    title: "Open provider approvals",
    description: "Fail-closed Meta / Razorpay / marketplace checklist.",
    href: "/admin/settings",
    orgTypes: ["platform_admin"],
  },
];

function flagAllows(item: ChecklistItemDef, flags: ChecklistFacts["flags"]): boolean {
  if (!item.requiresLive) return true;
  switch (item.requiresLive) {
    case "leadCrm":
      return flags.leadCrmLive;
    case "agencyClients":
      return flags.agencyClientsLive;
    case "aiStudio":
      return flags.aiStudioLive;
    case "marketplace":
      return flags.marketplaceLive;
    case "regionalMedia":
      return flags.regionalMediaLive;
    default:
      return true;
  }
}

function isComplete(id: ChecklistItemId, facts: ChecklistFacts): {
  complete: boolean;
  evidenceUnavailable: boolean;
} {
  switch (id) {
    case "complete_profile":
      return { complete: facts.hasDisplayName, evidenceUnavailable: false };
    case "explore_overview":
      return { complete: facts.welcomeSeen, evidenceUnavailable: false };
    case "create_first_lead":
      if (facts.leadCount == null) return { complete: false, evidenceUnavailable: true };
      return { complete: facts.leadCount > 0, evidenceUnavailable: false };
    case "open_pipeline":
      if (facts.leadCount == null) return { complete: false, evidenceUnavailable: true };
      return { complete: facts.leadCount > 0, evidenceUnavailable: false };
    case "schedule_follow_up":
      if (facts.followUpCount == null) return { complete: false, evidenceUnavailable: true };
      return { complete: facts.followUpCount > 0, evidenceUnavailable: false };
    case "link_client":
      if (facts.clientLinkCount == null) return { complete: false, evidenceUnavailable: true };
      return { complete: facts.clientLinkCount > 0, evidenceUnavailable: false };
    case "visit_automation":
      return { complete: facts.hasVisitedAutomation, evidenceUnavailable: false };
    case "visit_studio":
      return { complete: facts.hasVisitedStudio, evidenceUnavailable: false };
    case "visit_brand_home":
      return { complete: facts.hasVisitedBrandHome, evidenceUnavailable: false };
    case "visit_media_home":
      return { complete: facts.hasVisitedMediaHome, evidenceUnavailable: false };
    case "review_integrations":
      return { complete: facts.hasVisitedIntegrations, evidenceUnavailable: false };
    case "start_tour":
      return { complete: facts.tourStartedOrDone, evidenceUnavailable: false };
    case "open_help":
      return { complete: facts.hasOpenedHelp, evidenceUnavailable: false };
    case "submit_feedback":
      return { complete: facts.hasSubmittedFeedback, evidenceUnavailable: false };
    case "review_users":
      return { complete: facts.hasVisitedAdminUsers, evidenceUnavailable: false };
    case "review_orgs":
      return { complete: facts.hasVisitedAdminOrgs, evidenceUnavailable: false };
    case "review_provider_checklist":
      return { complete: facts.hasVisitedProviderChecklist, evidenceUnavailable: false };
    default:
      return { complete: false, evidenceUnavailable: false };
  }
}

export function buildChecklist(input: {
  orgType: ChecklistOrgType;
  facts: ChecklistFacts;
}): ChecklistItemState[] {
  return CHECKLIST_CATALOG.filter(
    (item) => item.orgTypes.includes(input.orgType) && flagAllows(item, input.facts.flags),
  ).map((item) => {
    const { complete, evidenceUnavailable } = isComplete(item.id, input.facts);
    return { ...item, complete, evidenceUnavailable };
  });
}

export function checklistSummary(items: ChecklistItemState[]): {
  total: number;
  complete: number;
  percent: number;
} {
  const total = items.length;
  const complete = items.filter((i) => i.complete).length;
  return {
    total,
    complete,
    percent: total === 0 ? 0 : Math.round((complete / total) * 100),
  };
}

/** Map self-serve org_type + optional media surface to checklist persona. */
export function resolveChecklistOrgType(input: {
  orgType: "agency" | "business" | "brand" | "creator" | null;
  isPlatformAdmin?: boolean;
  preferMediaPartner?: boolean;
}): ChecklistOrgType {
  if (input.isPlatformAdmin) return "platform_admin";
  if (input.preferMediaPartner) return "media_partner";
  if (input.orgType) return input.orgType;
  return "business";
}
