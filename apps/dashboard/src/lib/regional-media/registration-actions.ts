"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { requireDashboardWorkspace } from "../workspace";
import { prepareRegistration } from "./service";
import { fetchExistingHandles, insertRegionalMediaRegistration } from "./repo";

const PATH = "/app/media";

function deny(code: string): never {
  redirect(`${PATH}?error=${encodeURIComponent(code)}`);
}

export async function registerMediaPageAction(formData: FormData) {
  const workspace = await requireDashboardWorkspace(PATH);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny("forbidden");

  const regionIds = String(formData.get("regionIds") ?? "")
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);

  const existingHandles = await fetchExistingHandles();
  const prepared = prepareRegistration({
    actorUserId: workspace.userId,
    ownerUserId: workspace.userId,
    orgRole:
      workspace.active.role === "owner" || workspace.active.role === "admin"
        ? workspace.active.role
        : "member",
    existingHandles,
    draft: {
      displayName: String(formData.get("displayName") ?? ""),
      headline: String(formData.get("headline") ?? "") || null,
      bio: String(formData.get("bio") ?? "") || null,
      platform: String(formData.get("platform") ?? ""),
      handle: String(formData.get("handle") ?? ""),
      pageUrl: String(formData.get("pageUrl") ?? "") || null,
      category: String(formData.get("category") ?? "") || undefined,
      regionIds,
      privateEmail: String(formData.get("privateEmail") ?? "") || null,
      privatePhone: String(formData.get("privatePhone") ?? "") || null,
      visibility: "private",
      status: "draft",
    },
  });
  if (!prepared.ok) deny(prepared.error);

  const persisted = await insertRegionalMediaRegistration({
    organizationId: workspace.active.organizationId,
    ownerUserId: workspace.userId,
    draft: prepared.value,
  });
  if (!persisted.ok) deny(persisted.error);

  revalidatePath(PATH);
  redirect(`${PATH}?registered=1&id=${encodeURIComponent(persisted.id)}`);
}
