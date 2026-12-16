"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { requireDashboardWorkspace } from "../workspace";
import { prepareServiceUpsert } from "./service";
import { fetchOrgMediaPages, insertMediaServiceDraft } from "./repo";

const PATH = "/app/media/services";

function deny(code: string): never {
  redirect(`${PATH}?error=${encodeURIComponent(code)}`);
}

export async function createMediaServiceDraftAction(formData: FormData) {
  const workspace = await requireDashboardWorkspace(PATH);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny("forbidden");

  const pageId = String(formData.get("pageId") ?? "").trim();
  const priceInr = Number(formData.get("priceInr") ?? "");
  const priceMinor =
    Number.isFinite(priceInr) && priceInr > 0 ? Math.round(priceInr * 100) : 0;

  const pages = await fetchOrgMediaPages(workspace.active.organizationId);
  const page = pages.find((p) => p.id === pageId);
  if (!page) deny("page_not_found");

  const prepared = prepareServiceUpsert({
    draft: {
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? "") || null,
      deliverables: String(formData.get("deliverables") ?? "")
        .split(",")
        .map((d) => d.trim())
        .filter(Boolean),
      priceMinor,
      currency: "INR",
      status: "draft",
    },
    pageOwnershipVerified: page.ownershipVerified,
    pageStatus: page.status,
    actorOrgId: workspace.active.organizationId,
    listingOrgId: workspace.active.organizationId,
  });
  if (!prepared.ok) deny(prepared.error);

  const persisted = await insertMediaServiceDraft({
    organizationId: workspace.active.organizationId,
    pageId,
    draft: prepared.value,
  });
  if (!persisted.ok) deny(persisted.error);

  revalidatePath(PATH);
  redirect(`${PATH}?saved=1`);
}
