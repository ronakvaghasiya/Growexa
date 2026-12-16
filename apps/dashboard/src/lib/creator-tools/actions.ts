"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { isFeatureEnabled } from "../feature-flags";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { validateContractDraft } from "./contracts";
import { validateCreatorInvoiceDraft } from "./invoice";

function deny(path: string, code: string): never {
  redirect(`${path}?error=${code}`);
}

async function requireTools(path: string) {
  if (!isFeatureEnabled("creatorToolsLive")) deny(path, "tools_gated");
  const workspace = await requireDashboardWorkspace(path);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "org:manage")) deny(path, "forbidden");
  if (!dashboardSupabaseReady()) deny(path, "supabase_unconfigured");
  const supabase = await createDashboardSupabase();
  return { workspace, supabase };
}

export async function saveCreatorInvoiceAction(formData: FormData) {
  const path = "/app/creator/tools/invoices";
  const { workspace, supabase } = await requireTools(path);

  const lineRaw = String(formData.get("lineDescription") ?? "").trim();
  const qty = Number(formData.get("quantity") ?? 1);
  const unitInr = Number(formData.get("unitInr") ?? 0);
  const taxRateBps = Math.round(Number(formData.get("taxPct") ?? 0) * 100);

  const validated = validateCreatorInvoiceDraft({
    invoiceNumber: String(formData.get("invoiceNumber") ?? ""),
    clientName: String(formData.get("clientName") ?? ""),
    clientEmail: String(formData.get("clientEmail") ?? "") || null,
    lineItems: [
      {
        description: lineRaw,
        quantity: Number.isInteger(qty) ? qty : Math.floor(qty),
        unitMinor: Math.round(unitInr * 100),
      },
    ],
    taxRateBps,
    notes: String(formData.get("notes") ?? "") || null,
  });
  if (!validated.ok) deny(path, validated.error);

  const { error } = await supabase.from("creator_invoices").insert({
    organization_id: workspace.active.organizationId,
    owner_user_id: workspace.userId,
    invoice_number: validated.value.invoiceNumber,
    client_name: validated.value.clientName,
    client_email: validated.value.clientEmail,
    line_items: validated.value.lineItems,
    subtotal_minor: validated.value.subtotalMinor,
    tax_minor: validated.value.taxMinor,
    total_minor: validated.value.totalMinor,
    currency: "INR",
    status: "draft",
    notes: validated.value.notes,
  });
  if (error) deny(path, "persist_failed");
  revalidatePath(path);
  redirect(`${path}?saved=1`);
}

export async function saveCollabContractAction(formData: FormData) {
  const path = "/app/creator/tools/contracts";
  const { workspace, supabase } = await requireTools(path);
  const feeInr = String(formData.get("feeInr") ?? "").trim();
  const feeMinor = feeInr === "" ? null : Math.round(Number(feeInr) * 100);

  const validated = validateContractDraft({
    title: String(formData.get("title") ?? ""),
    counterpartyName: String(formData.get("counterpartyName") ?? ""),
    bodyMarkdown: String(formData.get("bodyMarkdown") ?? ""),
    feeMinor,
  });
  if (!validated.ok) deny(path, validated.error);

  const { error } = await supabase.from("creator_collab_contracts").insert({
    organization_id: workspace.active.organizationId,
    owner_user_id: workspace.userId,
    title: validated.value.title,
    counterparty_name: validated.value.counterpartyName,
    body_markdown: validated.value.bodyMarkdown,
    fee_minor: validated.value.feeMinor,
    currency: "INR",
    status: "draft",
  });
  if (error) deny(path, "persist_failed");
  revalidatePath(path);
  redirect(`${path}?saved=1`);
}

export async function ensureReferralCodeAction() {
  const path = "/app/creator/tools/referrals";
  const { workspace, supabase } = await requireTools(path);
  const orgId = workspace.active.organizationId;
  const { data: existing } = await supabase
    .from("creator_referral_codes")
    .select("code")
    .eq("organization_id", orgId)
    .maybeSingle();
  if (existing) {
    revalidatePath(path);
    redirect(path);
  }
  const code = `GX-${orgId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
  const { error } = await supabase.from("creator_referral_codes").insert({
    organization_id: orgId,
    owner_user_id: workspace.userId,
    code,
    active: true,
  });
  if (error) deny(path, "persist_failed");
  revalidatePath(path);
  redirect(`${path}?created=1`);
}

export async function ensureWalletAccountAction() {
  const path = "/app/creator/earnings";
  const { workspace, supabase } = await requireTools(path);
  const orgId = workspace.active.organizationId;
  const { data: existing } = await supabase
    .from("creator_wallet_accounts")
    .select("id")
    .eq("organization_id", orgId)
    .maybeSingle();
  if (existing) {
    revalidatePath(path);
    redirect(path);
  }
  const { error } = await supabase.from("creator_wallet_accounts").insert({
    organization_id: orgId,
    currency: "INR",
  });
  if (error) deny(path, "persist_failed");
  revalidatePath(path);
  redirect(`${path}?wallet=1`);
}
