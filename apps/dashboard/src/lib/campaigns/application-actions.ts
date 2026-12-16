"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { requireDashboardWorkspace } from "../workspace";
import { reviewCampaignApplication } from "./repo";

const PATH = "/app/brand/campaigns/applications";

function deny(code: string): never {
  redirect(`${PATH}?error=${encodeURIComponent(code)}`);
}

export async function reviewCampaignApplicationAction(formData: FormData) {
  const workspace = await requireDashboardWorkspace(PATH);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny("forbidden");
  if (workspace.active.organization.orgType !== "brand") deny("forbidden");

  const applicationId = String(formData.get("applicationId") ?? "").trim();
  const toStatusRaw = String(formData.get("toStatus") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim() || null;
  if (!applicationId) deny("invalid_application");
  if (!["shortlisted", "accepted", "rejected"].includes(toStatusRaw)) {
    deny("invalid_transition");
  }

  const result = await reviewCampaignApplication({
    organizationId: workspace.active.organizationId,
    decidedBy: workspace.userId,
    applicationId,
    toStatus: toStatusRaw as "shortlisted" | "accepted" | "rejected",
    reason,
  });
  if (!result.ok) deny(result.error);

  revalidatePath(PATH);
  redirect(`${PATH}?reviewed=1`);
}
