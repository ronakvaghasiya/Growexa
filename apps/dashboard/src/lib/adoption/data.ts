import {
  buildChecklist,
  checklistSummary,
  resolveChecklistOrgType,
  resolveTourPersona,
  templatesForOrg,
  TOURS,
  filterTourForNav,
  searchHelpArticles,
  type ChecklistFacts,
  type ChecklistItemState,
} from "@growexa/adoption";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { FEATURE_FLAGS } from "../feature-flags";
import { isN8nConfigured } from "../crm/automation";
import { isOpenAiConfigured } from "../ai/openai";
import type { DashboardWorkspace } from "../workspace";
import { rowToProgress, type ProgressRow, type VisitFlags } from "./types";

async function countOrNull(
  supabase: Awaited<ReturnType<typeof createDashboardSupabase>>,
  table: string,
  organizationId: string,
): Promise<number | null> {
  try {
    const { count, error } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId);
    if (error) return null;
    return count ?? 0;
  } catch {
    return null;
  }
}

export async function loadAdoptionProgress(
  userId: string,
  organizationId: string,
): Promise<ReturnType<typeof rowToProgress> | null> {
  if (!dashboardSupabaseReady()) return null;
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("user_adoption_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("organization_id", organizationId)
    .eq("surface", "dashboard")
    .maybeSingle();
  if (error || !data) return null;
  return rowToProgress(data as ProgressRow);
}

export async function ensureAdoptionProgress(
  organizationId: string,
): Promise<ReturnType<typeof rowToProgress> | null> {
  if (!dashboardSupabaseReady()) return null;
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase.rpc("upsert_adoption_progress", {
    p_surface: "dashboard",
    p_organization_id: organizationId,
  });
  if (error || !data) return null;
  return rowToProgress(data as ProgressRow);
}

export async function loadChecklistForWorkspace(workspace: DashboardWorkspace): Promise<{
  items: ChecklistItemState[];
  summary: { total: number; complete: number; percent: number };
  progress: ReturnType<typeof rowToProgress> | null;
  persona: ReturnType<typeof resolveTourPersona>;
  preferMediaPartner: boolean;
}> {
  const orgId = workspace.active.organizationId;
  const orgType = workspace.active.organization.orgType;
  const preferMediaPartner = false;

  let progress = await loadAdoptionProgress(workspace.userId, orgId);
  if (!progress) {
    progress = await ensureAdoptionProgress(orgId);
  }

  const visits: VisitFlags = progress?.visitFlags ?? {};
  let leadCount: number | null = null;
  let clientLinkCount: number | null = null;
  let followUpCount: number | null = null;

  if (dashboardSupabaseReady()) {
    const supabase = await createDashboardSupabase();
    [leadCount, clientLinkCount, followUpCount] = await Promise.all([
      countOrNull(supabase, "leads", orgId),
      orgType === "agency"
        ? (async () => {
            try {
              const { count, error } = await supabase
                .from("agency_client_links")
                .select("id", { count: "exact", head: true })
                .eq("agency_organization_id", orgId);
              if (error) return null;
              return count ?? 0;
            } catch {
              return null;
            }
          })()
        : Promise.resolve(0),
      countOrNull(supabase, "lead_follow_ups", orgId),
    ]);
  }

  const facts: ChecklistFacts = {
    hasDisplayName: Boolean(workspace.displayName?.trim()),
    welcomeSeen: Boolean(progress?.welcomeSeenAt),
    tourStartedOrDone:
      progress?.tourStatus === "completed" ||
      progress?.tourStatus === "in_progress" ||
      progress?.tourStatus === "skipped",
    leadCount,
    clientLinkCount,
    followUpCount,
    hasVisitedAutomation: Boolean(visits.automation),
    hasVisitedStudio: Boolean(visits.studio),
    hasVisitedBrandHome: Boolean(visits.brandHome),
    hasVisitedMediaHome: Boolean(visits.mediaHome),
    hasVisitedIntegrations: Boolean(visits.integrations),
    hasOpenedHelp: Boolean(visits.help),
    hasSubmittedFeedback: Boolean(visits.feedback),
    hasVisitedAdminUsers: false,
    hasVisitedAdminOrgs: false,
    hasVisitedProviderChecklist: false,
    flags: {
      leadCrmLive: FEATURE_FLAGS.leadCrmLive,
      agencyClientsLive: FEATURE_FLAGS.agencyClientsLive,
      aiStudioLive: FEATURE_FLAGS.aiStudioLive,
      marketplaceLive: FEATURE_FLAGS.marketplaceLive,
      regionalMediaLive: FEATURE_FLAGS.regionalMediaLive,
    },
  };

  const checklistOrg = resolveChecklistOrgType({ orgType, preferMediaPartner });
  const items = buildChecklist({ orgType: checklistOrg, facts });
  const persona = resolveTourPersona({ orgType, preferMediaPartner });

  return {
    items,
    summary: checklistSummary(items),
    progress,
    persona,
    preferMediaPartner,
  };
}

export async function loadAdoptionBundle(workspace: DashboardWorkspace) {
  const checklist = await loadChecklistForWorkspace(workspace);
  const tour = TOURS[checklist.persona];
  const steps = filterTourForNav(
    tour,
    workspace.nav.map((n) => n.id),
  );
  const templates = templatesForOrg(workspace.active.organization.orgType, {
    n8nConfigured: isN8nConfigured(),
    openaiConfigured: isOpenAiConfigured(),
    marketplaceLive: FEATURE_FLAGS.marketplaceLive || FEATURE_FLAGS.campaignsLive,
  });

  return {
    ...checklist,
    tourSteps: steps,
    tourLabel: tour.label,
    templates,
    helpPreview: searchHelpArticles("", {
      role: checklist.persona === "media_partner" ? "media_partner" : workspace.active.organization.orgType,
      limit: 5,
    }),
  };
}

export async function listProductUpdates(limit = 10) {
  if (!dashboardSupabaseReady()) return [];
  const supabase = await createDashboardSupabase();
  const { data, error } = await supabase
    .from("product_updates")
    .select("id, slug, title, summary, body, audience, published_at")
    .not("published_at", "is", null)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data;
}

export async function hasFeedback(userId: string): Promise<boolean> {
  if (!dashboardSupabaseReady()) return false;
  const supabase = await createDashboardSupabase();
  const { count, error } = await supabase
    .from("customer_feedback")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (error) return false;
  return (count ?? 0) > 0;
}
