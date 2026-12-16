"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { requireDashboardWorkspace } from "../workspace";
import { prepareWizardDraft } from "./service";
import { insertCampaignDraft } from "./repo";

const PATH = "/app/brand/campaigns/new";

function deny(code: string): never {
  redirect(`${PATH}?error=${encodeURIComponent(code)}`);
}

/** Local catalog / commercial draft create — never publishes. */
export async function createCampaignDraftAction(formData: FormData) {
  const workspace = await requireDashboardWorkspace(PATH);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny("forbidden");
  if (workspace.active.organization.orgType !== "brand") deny("forbidden");

  const channelsRaw = String(formData.get("channels") ?? "");
  const channels = channelsRaw
    .split(",")
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);

  const budgetInr = Number(formData.get("budgetInr") ?? "");
  const budgetTotalMinor =
    Number.isFinite(budgetInr) && budgetInr > 0 ? Math.round(budgetInr * 100) : null;

  const prepared = prepareWizardDraft({
    draft: {
      name: String(formData.get("name") ?? ""),
      objective: String(formData.get("objective") ?? "") || null,
      audienceSummary: String(formData.get("audienceSummary") ?? "") || null,
      channels,
      budgetTotalMinor,
      timezone: String(formData.get("timezone") ?? "Asia/Kolkata") || "Asia/Kolkata",
      wizardStep: "review",
      startsAt: String(formData.get("startsAt") ?? "") || null,
      endsAt: String(formData.get("endsAt") ?? "") || null,
    },
  });
  if (!prepared.ok) deny(prepared.error);

  const persisted = await insertCampaignDraft({
    organizationId: workspace.active.organizationId,
    createdBy: workspace.userId,
    draft: prepared.value,
  });
  if (!persisted.ok) deny(persisted.error);

  revalidatePath("/app/brand/campaigns");
  revalidatePath(PATH);
  redirect(`/app/brand/campaigns?created=1&id=${encodeURIComponent(persisted.id)}`);
}
