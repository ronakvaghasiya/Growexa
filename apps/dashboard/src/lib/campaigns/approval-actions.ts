"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { requireDashboardWorkspace } from "../workspace";
import { reviewCampaignSubmission } from "./repo";

const PATH = "/app/brand/approvals";

function deny(code: string): never {
  redirect(`${PATH}?error=${encodeURIComponent(code)}`);
}

export async function reviewSubmissionAction(formData: FormData) {
  const workspace = await requireDashboardWorkspace(PATH);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny("forbidden");
  if (workspace.active.organization.orgType !== "brand") deny("forbidden");

  const submissionId = String(formData.get("submissionId") ?? "").trim();
  const toStatusRaw = String(formData.get("toStatus") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim() || null;
  if (!submissionId) deny("submission_not_found");
  if (!["approved", "rejected", "revision_requested", "under_review"].includes(toStatusRaw)) {
    deny("invalid_transition");
  }

  const role =
    workspace.active.role === "owner" || workspace.active.role === "admin"
      ? workspace.active.role
      : "member";

  const result = await reviewCampaignSubmission({
    organizationId: workspace.active.organizationId,
    reviewedBy: workspace.userId,
    reviewerRole: role,
    submissionId,
    toStatus: toStatusRaw as "approved" | "rejected" | "revision_requested" | "under_review",
    reason,
  });
  if (!result.ok) deny(result.error);

  revalidatePath(PATH);
  revalidatePath("/app/brand/campaigns/deliverables");
  redirect(`${PATH}?reviewed=1`);
}
