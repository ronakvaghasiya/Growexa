import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">{title}</h1>
        {description ? <p className="mt-1 text-sm text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

const ERROR_COPY: Record<string, string> = {
  validation: "Check the highlighted fields and try again.",
  forbidden: "You do not have permission for that action.",
  not_found: "Record not found in this workspace.",
  invalid_transition: "That stage change is not allowed.",
  invalid_status: "Unknown stage.",
  invalid_assignee: "Assignee must be an active workspace member.",
  assign_conflict: "Lead changed concurrently — refresh and retry.",
  create_failed: "Could not create the record (database unavailable or denied).",
  update_failed: "Could not save lead.",
  supabase_unconfigured: "Supabase is not configured in this environment.",
  ai_gated: "AI qualification is unavailable until a provider is configured.",
  email_gated: "Follow-up email is unavailable until delivery is configured.",
  no_email: "Lead has no email address.",
  duplicate_reminder: "Identical follow-up reminder already exists.",
  csv_empty: "CSV had no valid rows.",
  all_duplicates: "All CSV rows were duplicates for this tenant.",
  import_failed: "CSV import failed.",
  secret_too_short: "Ingest secret must be at least 16 characters.",
  invalid_display_name: "Client display name must be 1–160 characters.",
  invalid_input: "Missing or invalid input.",
  same_organization: "Agency and client workspaces must be different.",
  duplicate_client: "An active link to that client already exists.",
  client_limit: "Client workspace limit reached for this plan.",
  already_revoked: "That client link is already revoked.",
  not_agency_workspace: "Client links are only available on agency workspaces.",
  agency_clients_gated: "Client management is unavailable in this environment.",
  agency_team_gated: "Team management is unavailable in this environment.",
  agency_approvals_gated: "Approvals are unavailable in this environment.",
  agency_tasks_gated: "Tasks are unavailable in this environment.",
  agency_reports_gated: "Client reports are unavailable in this environment.",
  agency_branding_gated: "Agency branding is unavailable in this environment.",
  agency_settings_gated: "Agency workspace settings are unavailable in this environment.",
  invalid_timezone: "Choose a valid IANA timezone (e.g. Asia/Kolkata).",
  invalid_notes: "Notes must be 1–4000 characters when provided.",
  email_mismatch: "Sign in with the email address on the invitation.",
  email_required: "A verified email is required to accept.",
  email_unverified: "Verify your email before accepting an invitation.",
  invitation_expired: "That invitation has expired.",
  invalid_token: "That invitation token is invalid.",
  accept_failed: "Could not accept the invitation.",
  invalid_logo_path: "Logo path must be 1–500 characters.",
  remote_logo_forbidden: "Remote logo URLs are not allowed — use a storage path.",
  invalid_primary_color: "Primary color must be a #RRGGBB hex value.",
  invalid_accent_color: "Accent color must be a #RRGGBB hex value.",
  invalid_disclosure: "Disclosure must be 1–1000 characters.",
  disclosure_must_mention_growexa: "Disclosure must mention Growexa.",
  invalid_description: "Description must be 1–4000 characters when provided.",
  invalid_due_at: "Due date must be a valid date and time.",
  forbidden_assignee: "Assignee must be authorized on the linked client.",
  invalid_email: "Enter a valid email address.",
  invalid_expiry: "Invitation expiry must be in the future.",
  invalid_role: "Choose a valid team role.",
  duplicate_invite: "A pending invitation already exists for that email.",
  seat_limit: "Seat limit reached for this plan.",
  privilege_escalation: "You cannot invite someone at a higher role than your own.",
  invitation_not_pending: "That invitation is no longer pending.",
  invalid_title: "Title must be 1–200 characters.",
  invalid_source: "Source label must be 1–64 characters.",
  invalid_metrics: "Metrics must be non-negative sourced numbers only.",
  invalid_period: "Period end must be on or after period start.",
  invalid_asset_ref: "Asset reference must be 1–500 characters when provided.",
  invalid_decision: "Choose approve, deny, or cancel.",
  invalid_note: "Decision note is too long.",
  invalid_reviewer: "Reviewer must be a valid user.",
  link_inactive: "That client link is inactive or revoked.",
  not_pending: "That approval is no longer pending.",
  persist_failed: "Could not save — database unavailable or denied.",
  audit_persist_failed: "Saved, but audit log write failed — refresh and retry if needed.",
  agents_gated: "AI Agents are unavailable in this environment.",
  invalid_agent: "Unknown agent.",
  invalid_message: "Enter a message (1–8000 characters).",
  invalid_approval: "Invalid approval request.",
  approval_not_found: "That approval was not found in this workspace.",
  missing_key: "AI provider key is not configured — runs stay gated.",
  budget_exhausted: "Monthly token budget exhausted for this agent.",
  campaigns_gated: "Campaign drafts are unavailable until campaignsLive or localCatalogWrites.",
  invalid_name: "Name must be 1–160 characters.",
  campaign_applications_gated: "Campaign applications are unavailable until localCatalogWrites or applications live.",
  campaign_deliverables_gated: "Deliverable approvals are unavailable until localCatalogWrites or deliverables live.",
  application_not_found: "That application was not found in this workspace.",
  submission_not_found: "That submission was not found in this workspace.",
  cannot_accept: "Cannot accept — invalid transition or another application already accepted.",
  rejection_reason_required: "Provide a rejection reason.",
  reason_required: "Provide a reason for this decision.",
  invalid_application: "Invalid application.",
  invalid_content_url: "Content URL must be https://.",
  empty_submission: "Submission needs a content URL or notes.",
  page_not_found: "That media page was not found in this workspace.",
  regional_media_gated: "Regional media writes are unavailable in this environment.",
  invalid_price_minor: "Price must be a positive INR amount.",
  invalid_currency: "Currency must be INR.",
  publish_requires_verified_page: "Publishing requires an ownership-verified published page.",
  duplicate_handle: "That platform/handle is already registered.",
  invalid_objective: "Objective is too long.",
  invalid_audience: "Audience summary is too long.",
  invalid_channels: "Use allowed channels: instagram, youtube, whatsapp, regional_media, other.",
  invalid_budget: "Budget must be a non-negative amount.",
  invalid_dates: "Check start/end dates.",
  invalid_starts_at: "Start date is invalid.",
  invalid_ends_at: "End date is invalid.",
  invalid_date_range: "End must be after start.",
};

export function ErrorBanner({ code }: { code: string | null | undefined }) {
  if (!code) return null;
  const message = ERROR_COPY[code] ?? `Action failed (${code}).`;
  return (
    <div
      role="alert"
      className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      {message}
    </div>
  );
}
