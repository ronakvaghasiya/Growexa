import {
  buildChecklist,
  checklistSummary,
  defaultAdoptionProgress,
  filterTourForNav,
  resolveTourPersona,
  TOURS,
  type ChecklistFacts,
} from "@growexa/adoption";
import { createAdminSupabase, adminSupabaseReady } from "../supabase";
import type { ProgressRow } from "./types";
import { rowToProgress } from "./types";

export async function loadAdminAdoptionProgress(userId: string) {
  if (!adminSupabaseReady()) return null;
  const supabase = await createAdminSupabase();
  const { data, error } = await supabase
    .from("user_adoption_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("surface", "admin")
    .maybeSingle();
  if (error || !data) return null;
  return rowToProgress(data as ProgressRow);
}

export async function ensureAdminAdoptionProgress() {
  if (!adminSupabaseReady()) return null;
  const supabase = await createAdminSupabase();
  const { data, error } = await supabase.rpc("upsert_adoption_progress", {
    p_surface: "admin",
  });
  if (error || !data) return null;
  return rowToProgress(data as ProgressRow);
}

export async function loadAdminAdoptionBundle(input: {
  userId: string;
  navIds: string[];
}) {
  let progress = await loadAdminAdoptionProgress(input.userId);
  if (!progress) progress = await ensureAdminAdoptionProgress();
  if (!progress) {
    progress = {
      ...defaultAdoptionProgress({
        userId: input.userId,
        organizationId: null,
        surface: "admin",
      }),
      visitFlags: {},
    };
  }

  const visits = progress.visitFlags ?? {};
  const facts: ChecklistFacts = {
    hasDisplayName: true,
    welcomeSeen: Boolean(progress.welcomeSeenAt),
    tourStartedOrDone:
      progress.tourStatus === "completed" ||
      progress.tourStatus === "in_progress" ||
      progress.tourStatus === "skipped",
    leadCount: null,
    clientLinkCount: null,
    followUpCount: null,
    hasVisitedAutomation: false,
    hasVisitedStudio: false,
    hasVisitedBrandHome: false,
    hasVisitedMediaHome: false,
    hasVisitedIntegrations: false,
    hasOpenedHelp: Boolean(visits.help),
    hasSubmittedFeedback: Boolean(visits.feedback),
    hasVisitedAdminUsers: Boolean(visits.adminUsers),
    hasVisitedAdminOrgs: Boolean(visits.adminOrgs),
    hasVisitedProviderChecklist: Boolean(visits.providerChecklist),
    flags: {
      leadCrmLive: false,
      agencyClientsLive: false,
      aiStudioLive: false,
      marketplaceLive: false,
      regionalMediaLive: false,
    },
  };

  const items = buildChecklist({ orgType: "platform_admin", facts });
  const tour = TOURS.platform_admin;
  const tourSteps = filterTourForNav(tour, input.navIds);

  return {
    progress,
    items,
    summary: checklistSummary(items),
    tourSteps,
    tourLabel: tour.label,
    persona: resolveTourPersona({ isPlatformAdmin: true }),
  };
}

export type ActivationRow = {
  userId: string;
  displayName: string | null;
  onboardingCompletedAt: string | null;
  welcomeSeenAt: string | null;
  tourStatus: string | null;
  wizardCompletedAt: string | null;
  organizationName: string | null;
  orgType: string | null;
};

export async function listActivationTracking(limit = 50): Promise<ActivationRow[]> {
  if (!adminSupabaseReady()) return [];
  const supabase = await createAdminSupabase();

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, display_name, onboarding_completed_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !profiles) return [];

  const ids = profiles.map((p) => p.id as string);
  const { data: progressRows } = await supabase
    .from("user_adoption_progress")
    .select("user_id, welcome_seen_at, tour_status, wizard_completed_at, organization_id, surface")
    .in("user_id", ids)
    .eq("surface", "dashboard");

  const { data: memberships } = await supabase
    .from("organization_memberships")
    .select("user_id, organizations(name, org_type)")
    .in("user_id", ids)
    .eq("status", "active");

  const progressByUser = new Map(
    (progressRows ?? []).map((r) => [r.user_id as string, r]),
  );
  const orgByUser = new Map<string, { name: string; org_type: string }>();
  for (const m of memberships ?? []) {
    const org = m.organizations as { name?: string; org_type?: string } | null;
    if (org?.name && !orgByUser.has(m.user_id as string)) {
      orgByUser.set(m.user_id as string, {
        name: org.name,
        org_type: String(org.org_type ?? ""),
      });
    }
  }

  return profiles.map((p) => {
    const prog = progressByUser.get(p.id as string);
    const org = orgByUser.get(p.id as string);
    return {
      userId: p.id as string,
      displayName: (p.display_name as string | null) ?? null,
      onboardingCompletedAt: (p.onboarding_completed_at as string | null) ?? null,
      welcomeSeenAt: (prog?.welcome_seen_at as string | null) ?? null,
      tourStatus: (prog?.tour_status as string | null) ?? null,
      wizardCompletedAt: (prog?.wizard_completed_at as string | null) ?? null,
      organizationName: org?.name ?? null,
      orgType: org?.org_type ?? null,
    };
  });
}
