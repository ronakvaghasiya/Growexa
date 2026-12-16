"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can } from "@growexa/auth";
import { buildPrincipal } from "../nav";
import { createDashboardSupabase, dashboardSupabaseReady } from "../supabase";
import { requireDashboardWorkspace } from "../workspace";
import { isOpenAiConfigured, qualifyLeadIntent } from "./lead-ai";
import { parseLeadCsv } from "./lead-csv";
import { sendFollowUpEmail, isEmailProviderConfigured } from "./lead-email";
import { buildReminderKey, deriveFollowUpStatus } from "./follow-ups";
import { canTransitionLeadStatus, isLeadStatus, type LeadStatus } from "./lead-status";
import { computeScoreForLead, getLead } from "./leads-data";
import { validateLeadWrite } from "./lead-validation";
import { dispatchN8nLeadWorkflow } from "./automation";
import { sha256Hex } from "./lead-webhook";

function deny(path: string, code: string): never {
  redirect(`${path}?error=${encodeURIComponent(code)}`);
}

function assertDb(
  error: { message?: string; code?: string } | null,
  denyPath: string,
  code = "persist_failed",
): void {
  if (error) deny(denyPath, code);
}

async function requireLeadWrite(pathname: string) {
  if (!dashboardSupabaseReady()) deny(pathname, "supabase_unconfigured");
  const workspace = await requireDashboardWorkspace(pathname);
  const principal = buildPrincipal({
    orgRole: workspace.active.role,
    selfServeRole: workspace.active.organization.orgType,
    emailVerified: workspace.emailVerified,
  });
  if (!can(principal, "leads:write")) deny(pathname, "forbidden");
  return { workspace, principal, supabase: await createDashboardSupabase() };
}

async function recordActivity(
  supabase: Awaited<ReturnType<typeof createDashboardSupabase>>,
  input: {
    organizationId: string;
    leadId: string;
    actorUserId: string;
    eventType: string;
    body?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  const { error } = await supabase.from("lead_activities").insert({
    organization_id: input.organizationId,
    lead_id: input.leadId,
    actor_user_id: input.actorUserId,
    event_type: input.eventType,
    body: input.body ?? null,
    metadata: input.metadata ?? {},
  });
  // Fail closed — activity audit is required for CRM mutations.
  if (error) deny(`/app/leads/${input.leadId}`, "persist_failed");
}

function applyScoreFields(lead: Parameters<typeof computeScoreForLead>[0]) {
  const scored = computeScoreForLead(lead);
  return { score: scored.total, score_breakdown: scored };
}

export async function createLeadAction(formData: FormData) {
  const { workspace, supabase } = await requireLeadWrite("/app/leads");
  const orgId = workspace.active.organizationId;

  const parsed = validateLeadWrite({
    fullName: String(formData.get("full_name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    source: String(formData.get("source") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    nextAction: String(formData.get("next_action") ?? ""),
    nextActionDueAt: String(formData.get("next_action_due_at") ?? "") || null,
    ownerUserId: String(formData.get("owner_user_id") ?? "") || null,
    consent: formData.get("consent") === "on" || formData.get("consent") === "true",
    consentSource: "manual_form",
    status: "new",
  });

  if (!parsed.ok) deny("/app/leads/new", "validation");

  const v = parsed.value;
  const scoreFields = applyScoreFields({
    status: "new",
    email: v.email,
    phone: v.phone,
    source: v.source,
    consent_at: v.consent ? new Date().toISOString() : null,
    next_action: v.nextAction,
    notes: v.notes,
    ai_qualification: null,
    ai_qualification_override: null,
  });

  const { data, error } = await supabase
    .from("leads")
    .insert({
      organization_id: orgId,
      full_name: v.fullName,
      email: v.email,
      phone: v.phone,
      source: v.source || "manual",
      notes: v.notes,
      next_action: v.nextAction,
      next_action_due_at: v.nextActionDueAt,
      owner_user_id: v.ownerUserId || workspace.userId,
      status: "new",
      consent_at: v.consent ? new Date().toISOString() : null,
      consent_source: v.consent ? "manual_form" : null,
      ...scoreFields,
    })
    .select("id")
    .single();

  if (error || !data) deny("/app/leads/new", "create_failed");

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId: data.id,
    actorUserId: workspace.userId,
    eventType: "lead_created",
    body: "Lead created manually",
  });

  if (v.nextAction && v.nextActionDueAt) {
    const { error: followUpError } = await supabase.from("lead_follow_ups").insert({
      organization_id: orgId,
      lead_id: data.id,
      assignee_user_id: v.ownerUserId || workspace.userId,
      created_by: workspace.userId,
      title: v.nextAction,
      due_at: v.nextActionDueAt,
      timezone: "UTC",
      status: "pending",
      reminder_key: buildReminderKey(data.id, v.nextActionDueAt, v.nextAction),
    });
    assertDb(followUpError, `/app/leads/${data.id}`);
  }

  void dispatchN8nLeadWorkflow({
    organizationId: orgId,
    workflowKey: "lead_created",
    payload: { leadId: data.id },
  });

  revalidatePath("/app/leads");
  revalidatePath("/app/pipeline");
  revalidatePath("/app/follow-ups");
  redirect(`/app/leads/${data.id}`);
}

export async function updateLeadAction(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const { workspace, supabase } = await requireLeadWrite(`/app/leads/${leadId}`);
  const orgId = workspace.active.organizationId;

  const existing = await getLead(orgId, leadId);
  if (!existing) deny("/app/leads", "not_found");

  const parsed = validateLeadWrite({
    fullName: String(formData.get("full_name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    source: String(formData.get("source") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    nextAction: String(formData.get("next_action") ?? ""),
    nextActionDueAt: String(formData.get("next_action_due_at") ?? "") || null,
    status: String(formData.get("status") ?? existing.status),
    ownerUserId: String(formData.get("owner_user_id") ?? "") || null,
    consent: formData.get("consent") === "on" || Boolean(existing.consent_at),
    consentSource: existing.consent_source || "manual_form",
    emailSuppressed: formData.get("email_suppressed") === "on",
  });
  if (!parsed.ok) deny(`/app/leads/${leadId}`, "validation");

  const v = parsed.value;
  const nextStatus = v.status ?? existing.status;
  if (!canTransitionLeadStatus(existing.status, nextStatus)) {
    deny(`/app/leads/${leadId}`, "invalid_transition");
  }

  const scoreFields = applyScoreFields({
    status: nextStatus,
    email: v.email,
    phone: v.phone,
    source: v.source,
    consent_at: v.consent ? existing.consent_at ?? new Date().toISOString() : null,
    next_action: v.nextAction,
    notes: v.notes,
    ai_qualification: existing.ai_qualification,
    ai_qualification_override: existing.ai_qualification_override,
  });

  const contactedAt =
    nextStatus === "contacted" && !existing.contacted_at
      ? new Date().toISOString()
      : existing.contacted_at;

  const { error } = await supabase
    .from("leads")
    .update({
      full_name: v.fullName,
      email: v.email,
      phone: v.phone,
      source: v.source,
      notes: v.notes,
      next_action: v.nextAction,
      next_action_due_at: v.nextActionDueAt,
      status: nextStatus,
      owner_user_id: v.ownerUserId,
      email_suppressed: v.emailSuppressed,
      consent_at: v.consent ? existing.consent_at ?? new Date().toISOString() : existing.consent_at,
      contacted_at: contactedAt,
      ...scoreFields,
    })
    .eq("id", leadId)
    .eq("organization_id", orgId);

  if (error) deny(`/app/leads/${leadId}`, "update_failed");

  if (existing.status !== nextStatus) {
    await recordActivity(supabase, {
      organizationId: orgId,
      leadId,
      actorUserId: workspace.userId,
      eventType: "status_changed",
      body: `${existing.status} → ${nextStatus}`,
      metadata: { from: existing.status, to: nextStatus },
    });
    void dispatchN8nLeadWorkflow({
      organizationId: orgId,
      workflowKey: "lead_stage_changed",
      payload: { leadId, from: existing.status, to: nextStatus },
    });
  } else {
    await recordActivity(supabase, {
      organizationId: orgId,
      leadId,
      actorUserId: workspace.userId,
      eventType: "lead_updated",
      body: "Lead fields updated",
    });
  }

  revalidatePath(`/app/leads/${leadId}`);
  revalidatePath("/app/leads");
  revalidatePath("/app/pipeline");
  redirect(`/app/leads/${leadId}?saved=1`);
}

export async function updateLeadStatusAction(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const toStatus = String(formData.get("status") ?? "");
  const returnTo = String(formData.get("return_to") ?? "/app/pipeline");
  const { workspace, supabase } = await requireLeadWrite(returnTo);
  const orgId = workspace.active.organizationId;

  if (!isLeadStatus(toStatus)) deny(returnTo, "invalid_status");
  const existing = await getLead(orgId, leadId);
  if (!existing) deny(returnTo, "not_found");
  if (!canTransitionLeadStatus(existing.status, toStatus as LeadStatus)) {
    deny(returnTo, "invalid_transition");
  }

  const scoreFields = applyScoreFields({ ...existing, status: toStatus as LeadStatus });
  const contactedAt =
    toStatus === "contacted" && !existing.contacted_at
      ? new Date().toISOString()
      : existing.contacted_at;

  const { error } = await supabase
    .from("leads")
    .update({ status: toStatus, contacted_at: contactedAt, ...scoreFields })
    .eq("id", leadId)
    .eq("organization_id", orgId);

  if (error) deny(returnTo, "update_failed");

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId,
    actorUserId: workspace.userId,
    eventType: "status_changed",
    body: `${existing.status} → ${toStatus}`,
    metadata: { from: existing.status, to: toStatus },
  });

  void dispatchN8nLeadWorkflow({
    organizationId: orgId,
    workflowKey: "lead_stage_changed",
    payload: { leadId, from: existing.status, to: toStatus },
  });

  revalidatePath("/app/pipeline");
  revalidatePath("/app/leads");
  revalidatePath(`/app/leads/${leadId}`);
  redirect(`${returnTo}?moved=1`);
}

export async function assignLeadAction(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const toUserId = String(formData.get("owner_user_id") ?? "") || null;
  const { workspace, supabase } = await requireLeadWrite(`/app/leads/${leadId}`);
  const orgId = workspace.active.organizationId;
  const existing = await getLead(orgId, leadId);
  if (!existing) deny("/app/leads", "not_found");

  if (toUserId) {
    const { data: membership } = await supabase
      .from("organization_memberships")
      .select("user_id")
      .eq("organization_id", orgId)
      .eq("user_id", toUserId)
      .eq("status", "active")
      .maybeSingle();
    if (!membership) deny(`/app/leads/${leadId}`, "invalid_assignee");
  }

  const { error } = await supabase
    .from("leads")
    .update({ owner_user_id: toUserId })
    .eq("id", leadId)
    .eq("organization_id", orgId)
    .eq("updated_at", existing.updated_at);

  if (error) deny(`/app/leads/${leadId}`, "assign_conflict");

  const { error: assignError } = await supabase.from("lead_assignments").insert({
    organization_id: orgId,
    lead_id: leadId,
    from_user_id: existing.owner_user_id,
    to_user_id: toUserId,
    assigned_by: workspace.userId,
  });
  assertDb(assignError, `/app/leads/${leadId}`);

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId,
    actorUserId: workspace.userId,
    eventType: "assigned",
    body: toUserId ? `Assigned to member` : "Unassigned",
    metadata: { from: existing.owner_user_id, to: toUserId },
  });

  revalidatePath(`/app/leads/${leadId}`);
  redirect(`/app/leads/${leadId}?assigned=1`);
}

export async function addLeadNoteAction(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const { workspace, supabase } = await requireLeadWrite(`/app/leads/${leadId}`);
  if (!body || body.length > 4000) deny(`/app/leads/${leadId}`, "validation");

  const existing = await getLead(workspace.active.organizationId, leadId);
  if (!existing) deny("/app/leads", "not_found");

  await recordActivity(supabase, {
    organizationId: workspace.active.organizationId,
    leadId,
    actorUserId: workspace.userId,
    eventType: "note",
    body,
  });

  revalidatePath(`/app/leads/${leadId}`);
  redirect(`/app/leads/${leadId}?note=1`);
}

export async function createFollowUpAction(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const dueAtRaw = String(formData.get("due_at") ?? "");
  const { workspace, supabase } = await requireLeadWrite(`/app/leads/${leadId}`);
  const orgId = workspace.active.organizationId;

  if (!title || title.length > 200) deny(`/app/leads/${leadId}`, "validation");
  const due = new Date(dueAtRaw);
  if (Number.isNaN(due.getTime())) deny(`/app/leads/${leadId}`, "validation");

  const existing = await getLead(orgId, leadId);
  if (!existing) deny("/app/leads", "not_found");

  const dueIso = due.toISOString();
  const reminderKey = buildReminderKey(leadId, dueIso, title);
  const status = deriveFollowUpStatus({ status: "pending", dueAt: dueIso });

  const { error } = await supabase.from("lead_follow_ups").insert({
    organization_id: orgId,
    lead_id: leadId,
    assignee_user_id: existing.owner_user_id ?? workspace.userId,
    created_by: workspace.userId,
    title,
    due_at: dueIso,
    timezone: "UTC",
    status,
    reminder_key: reminderKey,
  });

  if (error) {
    if (error.code === "23505") deny(`/app/leads/${leadId}`, "duplicate_reminder");
    deny(`/app/leads/${leadId}`, "followup_failed");
  }

  {
    const { error: leadNextError } = await supabase
      .from("leads")
      .update({ next_action: title, next_action_due_at: dueIso })
      .eq("id", leadId)
      .eq("organization_id", orgId);
    assertDb(leadNextError, `/app/leads/${leadId}`);
  }

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId,
    actorUserId: workspace.userId,
    eventType: "follow_up_created",
    body: title,
    metadata: { due_at: dueIso },
  });

  revalidatePath(`/app/leads/${leadId}`);
  revalidatePath("/app/follow-ups");
  redirect(`/app/leads/${leadId}?followup=1`);
}

export async function completeFollowUpAction(formData: FormData) {
  const followUpId = String(formData.get("follow_up_id") ?? "");
  const returnTo = String(formData.get("return_to") ?? "/app/follow-ups");
  const { workspace, supabase } = await requireLeadWrite(returnTo);
  const orgId = workspace.active.organizationId;

  const { data: row } = await supabase
    .from("lead_follow_ups")
    .select("*")
    .eq("id", followUpId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!row) deny(returnTo, "not_found");

  {
    const { error: completeError } = await supabase
      .from("lead_follow_ups")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", followUpId)
      .eq("organization_id", orgId);
    assertDb(completeError, returnTo);
  }

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId: row.lead_id,
    actorUserId: workspace.userId,
    eventType: "follow_up_completed",
    body: row.title,
  });

  revalidatePath("/app/follow-ups");
  revalidatePath(`/app/leads/${row.lead_id}`);
  redirect(`${returnTo}?completed=1`);
}

export async function cancelFollowUpAction(formData: FormData) {
  const followUpId = String(formData.get("follow_up_id") ?? "");
  const returnTo = String(formData.get("return_to") ?? "/app/follow-ups");
  const { workspace, supabase } = await requireLeadWrite(returnTo);
  const orgId = workspace.active.organizationId;

  const { data: row } = await supabase
    .from("lead_follow_ups")
    .select("*")
    .eq("id", followUpId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!row) deny(returnTo, "not_found");
  if (row.status === "completed" || row.status === "cancelled") {
    deny(returnTo, "invalid_transition");
  }

  {
    const { error: cancelError } = await supabase
      .from("lead_follow_ups")
      .update({ status: "cancelled" })
      .eq("id", followUpId)
      .eq("organization_id", orgId);
    assertDb(cancelError, returnTo);
  }

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId: row.lead_id,
    actorUserId: workspace.userId,
    eventType: "follow_up_cancelled",
    body: row.title,
  });

  revalidatePath("/app/follow-ups");
  revalidatePath(`/app/leads/${row.lead_id}`);
  redirect(`${returnTo}?cancelled=1`);
}

/** Reschedule a pending follow-up (real DB update — not a mock snooze). */
export async function rescheduleFollowUpAction(formData: FormData) {
  const followUpId = String(formData.get("follow_up_id") ?? "");
  const dueAtRaw = String(formData.get("due_at") ?? "");
  const returnTo = String(formData.get("return_to") ?? "/app/follow-ups");
  const { workspace, supabase } = await requireLeadWrite(returnTo);
  const orgId = workspace.active.organizationId;

  const due = new Date(dueAtRaw);
  if (Number.isNaN(due.getTime())) deny(returnTo, "validation");

  const { data: row } = await supabase
    .from("lead_follow_ups")
    .select("*")
    .eq("id", followUpId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!row) deny(returnTo, "not_found");
  if (row.status === "completed" || row.status === "cancelled") {
    deny(returnTo, "invalid_transition");
  }

  const dueIso = due.toISOString();
  const reminderKey = buildReminderKey(row.lead_id, dueIso, String(row.title));
  const status = deriveFollowUpStatus({ status: "pending", dueAt: dueIso });

  const { error } = await supabase
    .from("lead_follow_ups")
    .update({
      due_at: dueIso,
      status,
      reminder_key: reminderKey,
      completed_at: null,
    })
    .eq("id", followUpId)
    .eq("organization_id", orgId);

  if (error) {
    if (error.code === "23505") deny(returnTo, "duplicate_reminder");
    deny(returnTo, "update_failed");
  }

  {
    const { error: leadRescheduleError } = await supabase
      .from("leads")
      .update({ next_action: row.title, next_action_due_at: dueIso })
      .eq("id", row.lead_id)
      .eq("organization_id", orgId);
    assertDb(leadRescheduleError, returnTo);
  }

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId: row.lead_id,
    actorUserId: workspace.userId,
    eventType: "follow_up_rescheduled",
    body: String(row.title),
    metadata: { due_at: dueIso },
  });

  revalidatePath("/app/follow-ups");
  revalidatePath(`/app/leads/${row.lead_id}`);
  redirect(`${returnTo}?rescheduled=1`);
}

export async function qualifyLeadAction(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const { workspace, supabase } = await requireLeadWrite(`/app/leads/${leadId}`);
  const orgId = workspace.active.organizationId;
  const existing = await getLead(orgId, leadId);
  if (!existing) deny("/app/leads", "not_found");

  if (!isOpenAiConfigured()) {
    deny(`/app/leads/${leadId}`, "ai_gated");
  }

  const result = await qualifyLeadIntent({
    source: existing.source,
    notes: existing.notes,
    nextAction: existing.next_action,
    hasEmail: Boolean(existing.email),
    hasPhone: Boolean(existing.phone),
  });

  {
    const { error: usageError } = await supabase.from("ai_usage_events").insert({
      organization_id: orgId,
      lead_id: leadId,
      actor_user_id: workspace.userId,
      feature: "lead_qualification",
      model: result.ok ? result.model : null,
      input_tokens: result.ok ? result.inputTokens : null,
      output_tokens: result.ok ? result.outputTokens : null,
      status: result.ok ? "ok" : result.errorCode,
      error_code: result.ok ? null : result.errorCode,
    });
    assertDb(usageError, `/app/leads/${leadId}`);
  }

  if (!result.ok) deny(`/app/leads/${leadId}`, `ai_${result.errorCode}`);

  const qualification = {
    intent: result.intent,
    rationale: result.rationale,
    model: result.model,
    at: new Date().toISOString(),
  };

  const scoreFields = applyScoreFields({
    ...existing,
    ai_qualification: qualification,
  });

  {
    const { error: qualError } = await supabase
      .from("leads")
      .update({ ai_qualification: qualification, ...scoreFields })
      .eq("id", leadId)
      .eq("organization_id", orgId);
    assertDb(qualError, `/app/leads/${leadId}`);
  }

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId,
    actorUserId: workspace.userId,
    eventType: "ai_qualification",
    body: `Intent: ${result.intent}`,
    metadata: { intent: result.intent, model: result.model },
  });

  revalidatePath(`/app/leads/${leadId}`);
  redirect(`/app/leads/${leadId}?qualified=1`);
}

export async function overrideAiQualificationAction(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const override = String(formData.get("override") ?? "");
  const { workspace, supabase } = await requireLeadWrite(`/app/leads/${leadId}`);
  const orgId = workspace.active.organizationId;
  const existing = await getLead(orgId, leadId);
  if (!existing) deny("/app/leads", "not_found");

  const allowed = new Set(["high", "medium", "low", "unknown", ""]);
  if (!allowed.has(override)) deny(`/app/leads/${leadId}`, "validation");

  const scoreFields = applyScoreFields({
    ...existing,
    ai_qualification_override: override || null,
  });

  {
    const { error: overrideError } = await supabase
      .from("leads")
      .update({
        ai_qualification_override: override || null,
        ...scoreFields,
      })
      .eq("id", leadId)
      .eq("organization_id", orgId);
    assertDb(overrideError, `/app/leads/${leadId}`);
  }

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId,
    actorUserId: workspace.userId,
    eventType: "ai_override",
    body: override ? `Human override: ${override}` : "Cleared AI override",
  });

  revalidatePath(`/app/leads/${leadId}`);
  redirect(`/app/leads/${leadId}?override=1`);
}

export async function rescoreLeadAction(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const { workspace, supabase } = await requireLeadWrite(`/app/leads/${leadId}`);
  const orgId = workspace.active.organizationId;
  const existing = await getLead(orgId, leadId);
  if (!existing) deny("/app/leads", "not_found");

  const scoreFields = applyScoreFields(existing);
  {
    const { error: scoreError } = await supabase
      .from("leads")
      .update(scoreFields)
      .eq("id", leadId)
      .eq("organization_id", orgId);
    assertDb(scoreError, `/app/leads/${leadId}`);
  }

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId,
    actorUserId: workspace.userId,
    eventType: "rescored",
    body: `Score ${scoreFields.score}`,
    metadata: scoreFields.score_breakdown as unknown as Record<string, unknown>,
  });

  revalidatePath(`/app/leads/${leadId}`);
  redirect(`/app/leads/${leadId}?scored=1`);
}

export async function sendLeadFollowUpEmailAction(formData: FormData) {
  const leadId = String(formData.get("lead_id") ?? "");
  const templateKey = String(formData.get("template_key") ?? "reminder") as "reminder" | "intro";
  const { workspace, supabase } = await requireLeadWrite(`/app/leads/${leadId}`);
  const orgId = workspace.active.organizationId;
  const existing = await getLead(orgId, leadId);
  if (!existing) deny("/app/leads", "not_found");
  if (!existing.email) deny(`/app/leads/${leadId}`, "no_email");

  if (!isEmailProviderConfigured()) {
    deny(`/app/leads/${leadId}`, "email_gated");
  }

  const result = await sendFollowUpEmail({
    toEmail: existing.email,
    templateKey: templateKey === "intro" ? "intro" : "reminder",
    leadName: existing.full_name,
    nextAction: existing.next_action,
    consentAt: existing.consent_at,
    emailSuppressed: existing.email_suppressed,
  });

  {
    const { error: deliveryError } = await supabase.from("lead_email_deliveries").insert({
      organization_id: orgId,
      lead_id: leadId,
      template_key: templateKey,
      to_email: existing.email,
      status: result.ok ? "sent" : result.status === "suppressed" ? "suppressed" : result.status === "gated" ? "skipped" : "failed",
      provider: result.ok ? result.provider : null,
      provider_message_id: result.ok ? result.messageId ?? null : null,
      error_code: result.ok ? null : result.errorCode,
    });
    assertDb(deliveryError, `/app/leads/${leadId}`);
  }

  if (!result.ok) deny(`/app/leads/${leadId}`, `email_${result.errorCode}`);

  await recordActivity(supabase, {
    organizationId: orgId,
    leadId,
    actorUserId: workspace.userId,
    eventType: "email_sent",
    body: `Template ${templateKey}`,
  });

  revalidatePath(`/app/leads/${leadId}`);
  redirect(`/app/leads/${leadId}?emailed=1`);
}

export async function importLeadsCsvAction(formData: FormData) {
  const { workspace, supabase } = await requireLeadWrite("/app/leads");
  const orgId = workspace.active.organizationId;
  const file = formData.get("file");
  if (!(file instanceof File)) deny("/app/leads/import", "validation");

  const text = await file.text();
  const parsed = parseLeadCsv(text);
  if (parsed.rows.length === 0) deny("/app/leads/import", "csv_empty");

  const { data: existing } = await supabase
    .from("leads")
    .select("email")
    .eq("organization_id", orgId)
    .not("email", "is", null);

  const existingEmails = new Set(
    (existing ?? []).map((r) => String(r.email ?? "").toLowerCase()).filter(Boolean),
  );

  const toInsert = [];
  for (const row of parsed.rows) {
    if (row.email && existingEmails.has(row.email)) continue;
    const status = row.status ?? "new";
    const scoreFields = applyScoreFields({
      status,
      email: row.email ?? null,
      phone: row.phone ?? null,
      source: row.source ?? "csv_import",
      consent_at: null,
      next_action: row.next_action ?? null,
      notes: row.notes ?? null,
      ai_qualification: null,
      ai_qualification_override: null,
    });
    toInsert.push({
      organization_id: orgId,
      full_name: row.full_name ?? null,
      email: row.email ?? null,
      phone: row.phone ?? null,
      source: row.source ?? "csv_import",
      status,
      notes: row.notes ?? null,
      next_action: row.next_action ?? null,
      owner_user_id: workspace.userId,
      ...scoreFields,
    });
    if (row.email) existingEmails.add(row.email);
  }

  if (toInsert.length === 0) deny("/app/leads/import", "all_duplicates");

  const { error } = await supabase.from("leads").insert(toInsert);
  if (error) deny("/app/leads/import", "import_failed");

  revalidatePath("/app/leads");
  redirect(
    `/app/leads?imported=${toInsert.length}&csv_errors=${parsed.errors.length}`,
  );
}

export async function createIngestCredentialAction(formData: FormData) {
  const { workspace, supabase, principal } = await requireLeadWrite("/app/automation");
  if (!can(principal, "org:manage")) deny("/app/automation", "forbidden");

  const name = String(formData.get("name") ?? "Webhook").trim().slice(0, 80) || "Webhook";
  const secret = String(formData.get("secret") ?? "").trim();
  if (secret.length < 16) deny("/app/automation", "secret_too_short");

  const { error } = await supabase.from("lead_ingest_credentials").insert({
    organization_id: workspace.active.organizationId,
    name,
    secret_hash: sha256Hex(secret),
    created_by: workspace.userId,
  });

  if (error) deny("/app/automation", "credential_failed");

  // Return secret once via query is unsafe — instruct operator that plaintext is only shown at create time client-side.
  revalidatePath("/app/automation");
  redirect("/app/automation?credential=1");
}
