-- Growexa SCRUM-19 / T-204+: Campaign Management schema scaffolding
-- Extends campaigns + participants, briefs, budgets, invitations, applications,
-- deliverables, approvals, timeline, communication, commissions, settlements, reports.
-- Live campaign actions stay gated (platform_feature_flags.campaigns_live + app flags).
-- No seed campaigns, fabricated metrics, GMV, or settlements.

-- ---------------------------------------------------------------------------
-- Enums / status domains
-- ---------------------------------------------------------------------------

create type public.campaign_lifecycle_status as enum (
  'draft',
  'ready',
  'published',
  'active',
  'paused',
  'completed',
  'canceled',
  'archived'
);

create type public.campaign_wizard_step as enum (
  'objective',
  'audience',
  'channels',
  'budget',
  'dates',
  'review'
);

create type public.campaign_participant_role as enum (
  'owner',
  'brand_reviewer',
  'creator',
  'agency_operator',
  'observer'
);

create type public.campaign_participant_status as enum (
  'invited',
  'active',
  'declined',
  'removed',
  'completed'
);

create type public.campaign_brief_status as enum (
  'draft',
  'pending_approval',
  'approved',
  'superseded'
);

create type public.campaign_invitation_status as enum (
  'pending',
  'accepted',
  'declined',
  'expired',
  'canceled'
);

create type public.campaign_application_status as enum (
  'submitted',
  'shortlisted',
  'accepted',
  'rejected',
  'withdrawn'
);

create type public.campaign_deliverable_status as enum (
  'assigned',
  'in_progress',
  'submitted',
  'changes_requested',
  'approved',
  'overdue',
  'canceled'
);

create type public.campaign_submission_status as enum (
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'revision_requested'
);

create type public.campaign_settlement_status as enum (
  'pending',
  'provider_submitted',
  'confirmed',
  'failed',
  'canceled'
);

create type public.campaign_metric_source as enum (
  'self_reported',
  'verified_provider',
  'admin'
);

create type public.campaign_thread_visibility as enum (
  'participants',
  'brand_only',
  'creators_only'
);

-- ---------------------------------------------------------------------------
-- Extend base campaigns table (CRM stub → management)
-- ---------------------------------------------------------------------------

alter table public.campaigns
  add column if not exists objective text,
  add column if not exists audience_summary text,
  add column if not exists channels text[] not null default '{}',
  add column if not exists budget_total_minor bigint,
  add column if not exists currency text not null default 'INR',
  add column if not exists timezone text not null default 'Asia/Kolkata',
  add column if not exists accepting_applications boolean not null default false,
  add column if not exists wizard_step public.campaign_wizard_step not null default 'objective',
  add column if not exists lifecycle_status public.campaign_lifecycle_status not null default 'draft',
  add column if not exists published_at timestamptz,
  add column if not exists completed_at timestamptz;

alter table public.campaigns
  drop constraint if exists campaigns_currency_inr;
alter table public.campaigns
  add constraint campaigns_currency_inr check (currency = 'INR');

alter table public.campaigns
  drop constraint if exists campaigns_budget_nonneg;
alter table public.campaigns
  add constraint campaigns_budget_nonneg check (
    budget_total_minor is null or budget_total_minor >= 0
  );

alter table public.campaigns
  drop constraint if exists campaigns_objective_len;
alter table public.campaigns
  add constraint campaigns_objective_len check (
    objective is null or char_length(objective) between 1 and 2000
  );

alter table public.campaigns
  drop constraint if exists campaigns_audience_len;
alter table public.campaigns
  add constraint campaigns_audience_len check (
    audience_summary is null or char_length(audience_summary) between 1 and 2000
  );

alter table public.campaigns
  drop constraint if exists campaigns_tz_len;
alter table public.campaigns
  add constraint campaigns_tz_len check (char_length(timezone) between 1 and 64);

create index if not exists campaigns_lifecycle_idx
  on public.campaigns (organization_id, lifecycle_status);

-- Status history (append-only audit of lifecycle transitions)
create table if not exists public.campaign_status_history (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  from_status public.campaign_lifecycle_status,
  to_status public.campaign_lifecycle_status not null,
  reason text,
  actor_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint campaign_status_history_reason_len check (
    reason is null or char_length(reason) between 1 and 1000
  )
);

create index if not exists campaign_status_history_campaign_idx
  on public.campaign_status_history (campaign_id, created_at);

-- ---------------------------------------------------------------------------
-- Participants
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_participants (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  creator_profile_id uuid references public.marketplace_creator_profiles (id) on delete set null,
  role public.campaign_participant_role not null,
  status public.campaign_participant_status not null default 'invited',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaign_participants_identity check (
    user_id is not null or creator_profile_id is not null
  )
);

create unique index if not exists campaign_participants_user_uidx
  on public.campaign_participants (campaign_id, user_id)
  where user_id is not null;

create unique index if not exists campaign_participants_profile_uidx
  on public.campaign_participants (campaign_id, creator_profile_id)
  where creator_profile_id is not null;

create index if not exists campaign_participants_org_idx
  on public.campaign_participants (organization_id, status);

create trigger campaign_participants_set_updated_at
  before update on public.campaign_participants
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Briefs (versioned)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_briefs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  version integer not null,
  status public.campaign_brief_status not null default 'draft',
  requirements text not null default '',
  deliverables_summary text not null default '',
  disclosure_notes text,
  approval_criteria text,
  approved_at timestamptz,
  approved_by uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaign_briefs_version_positive check (version >= 1),
  constraint campaign_briefs_requirements_len check (char_length(requirements) <= 20000),
  constraint campaign_briefs_deliverables_len check (char_length(deliverables_summary) <= 10000),
  constraint campaign_briefs_disclosure_len check (
    disclosure_notes is null or char_length(disclosure_notes) <= 4000
  ),
  constraint campaign_briefs_criteria_len check (
    approval_criteria is null or char_length(approval_criteria) <= 4000
  )
);

create unique index if not exists campaign_briefs_version_uidx
  on public.campaign_briefs (campaign_id, version);

create index if not exists campaign_briefs_org_idx
  on public.campaign_briefs (organization_id, status);

create trigger campaign_briefs_set_updated_at
  before update on public.campaign_briefs
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Budget allocations + approved quote snapshots (INR minor units)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_budget_allocations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  label text not null,
  amount_minor bigint not null,
  currency text not null default 'INR',
  participant_id uuid references public.campaign_participants (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaign_budget_allocations_label_len check (char_length(label) between 1 and 160),
  constraint campaign_budget_allocations_amount_nonneg check (amount_minor >= 0),
  constraint campaign_budget_allocations_currency_inr check (currency = 'INR')
);

create index if not exists campaign_budget_allocations_campaign_idx
  on public.campaign_budget_allocations (campaign_id);

create trigger campaign_budget_allocations_set_updated_at
  before update on public.campaign_budget_allocations
  for each row
  execute function public.set_updated_at();

create table if not exists public.campaign_quote_snapshots (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subtotal_minor bigint not null,
  platform_fee_minor bigint not null default 0,
  gst_minor bigint not null default 0,
  gst_applicable boolean not null default false,
  gst_note text not null default 'GST not calculated — pending CA review (B-GST-2)',
  total_minor bigint not null,
  currency text not null default 'INR',
  fee_bps integer not null default 0,
  approved boolean not null default false,
  approved_at timestamptz,
  approved_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint campaign_quote_snapshots_amounts_nonneg check (
    subtotal_minor >= 0
    and platform_fee_minor >= 0
    and gst_minor >= 0
    and total_minor >= 0
  ),
  constraint campaign_quote_snapshots_currency_inr check (currency = 'INR'),
  constraint campaign_quote_snapshots_fee_bps check (fee_bps >= 0 and fee_bps <= 5000),
  constraint campaign_quote_snapshots_totals check (
    total_minor = subtotal_minor + platform_fee_minor + gst_minor
  )
);

create index if not exists campaign_quote_snapshots_campaign_idx
  on public.campaign_quote_snapshots (campaign_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Invitations (opted-in creators only; no bulk unsolicited)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_invitations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  creator_profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  invited_by uuid references auth.users (id) on delete set null,
  status public.campaign_invitation_status not null default 'pending',
  message text,
  expires_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaign_invitations_message_len check (
    message is null or char_length(message) between 1 and 2000
  )
);

create unique index if not exists campaign_invitations_unique_uidx
  on public.campaign_invitations (campaign_id, creator_profile_id);

create index if not exists campaign_invitations_org_idx
  on public.campaign_invitations (organization_id, status);

create trigger campaign_invitations_set_updated_at
  before update on public.campaign_invitations
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Applications (brand review workflow; distinct from marketplace applications ledger)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_applications (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  creator_profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  applicant_user_id uuid references auth.users (id) on delete set null,
  status public.campaign_application_status not null default 'submitted',
  pitch text,
  proposed_price_minor bigint,
  currency text not null default 'INR',
  rejection_reason text,
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaign_applications_pitch_len check (
    pitch is null or char_length(pitch) between 1 and 4000
  ),
  constraint campaign_applications_price_positive check (
    proposed_price_minor is null or proposed_price_minor > 0
  ),
  constraint campaign_applications_currency_inr check (currency = 'INR'),
  constraint campaign_applications_reject_reason check (
    rejection_reason is null or char_length(rejection_reason) between 1 and 1000
  )
);

create unique index if not exists campaign_applications_unique_uidx
  on public.campaign_applications (campaign_id, creator_profile_id);

create index if not exists campaign_applications_org_idx
  on public.campaign_applications (organization_id, status);

create trigger campaign_applications_set_updated_at
  before update on public.campaign_applications
  for each row
  execute function public.set_updated_at();

create table if not exists public.campaign_application_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.campaign_applications (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  from_status public.campaign_application_status,
  to_status public.campaign_application_status not null,
  reason text,
  actor_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists campaign_application_history_app_idx
  on public.campaign_application_history (application_id, created_at);

-- ---------------------------------------------------------------------------
-- Deliverables + submissions (versioned)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_deliverables (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  participant_id uuid references public.campaign_participants (id) on delete set null,
  title text not null,
  description text,
  due_at timestamptz,
  status public.campaign_deliverable_status not null default 'assigned',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaign_deliverables_title_len check (char_length(title) between 1 and 200),
  constraint campaign_deliverables_desc_len check (
    description is null or char_length(description) between 1 and 4000
  )
);

create index if not exists campaign_deliverables_campaign_idx
  on public.campaign_deliverables (campaign_id, status);

create trigger campaign_deliverables_set_updated_at
  before update on public.campaign_deliverables
  for each row
  execute function public.set_updated_at();

create table if not exists public.campaign_deliverable_submissions (
  id uuid primary key default gen_random_uuid(),
  deliverable_id uuid not null references public.campaign_deliverables (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  version integer not null,
  status public.campaign_submission_status not null default 'submitted',
  content_url text,
  notes text,
  submitted_by uuid references auth.users (id) on delete set null,
  submitted_at timestamptz not null default timezone('utc', now()),
  review_reason text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  constraint campaign_submissions_version_positive check (version >= 1),
  constraint campaign_submissions_url_https check (
    content_url is null or content_url ~ '^https://'
  ),
  constraint campaign_submissions_notes_len check (
    notes is null or char_length(notes) between 1 and 4000
  ),
  constraint campaign_submissions_review_reason_len check (
    review_reason is null or char_length(review_reason) between 1 and 2000
  )
);

create unique index if not exists campaign_submissions_version_uidx
  on public.campaign_deliverable_submissions (deliverable_id, version);

create index if not exists campaign_submissions_org_idx
  on public.campaign_deliverable_submissions (organization_id, status);

-- ---------------------------------------------------------------------------
-- Timeline events (chronological; timezone on campaign)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_timeline_events (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  event_type text not null,
  title text not null,
  occurred_at timestamptz not null,
  metadata jsonb not null default '{}'::jsonb,
  actor_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint campaign_timeline_event_type_len check (char_length(event_type) between 1 and 64),
  constraint campaign_timeline_title_len check (char_length(title) between 1 and 200)
);

create index if not exists campaign_timeline_events_campaign_idx
  on public.campaign_timeline_events (campaign_id, occurred_at);

-- ---------------------------------------------------------------------------
-- Communication threads (participant-scoped)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_threads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subject text not null,
  visibility public.campaign_thread_visibility not null default 'participants',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaign_threads_subject_len check (char_length(subject) between 1 and 200)
);

create index if not exists campaign_threads_campaign_idx
  on public.campaign_threads (campaign_id);

create trigger campaign_threads_set_updated_at
  before update on public.campaign_threads
  for each row
  execute function public.set_updated_at();

create table if not exists public.campaign_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.campaign_threads (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  sender_user_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint campaign_messages_body_len check (char_length(body) between 1 and 8000)
);

create index if not exists campaign_messages_thread_idx
  on public.campaign_messages (thread_id, created_at);

create table if not exists public.campaign_message_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.campaign_messages (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  reporter_user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint campaign_message_reports_reason_len check (char_length(reason) between 1 and 1000)
);

create unique index if not exists campaign_message_reports_unique_uidx
  on public.campaign_message_reports (message_id, reporter_user_id);

-- ---------------------------------------------------------------------------
-- Commission snapshots (versioned rules; no retroactive rewrite)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_commission_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete cascade,
  name text not null,
  fee_bps integer not null,
  version integer not null,
  active boolean not null default true,
  effective_from timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  constraint campaign_commission_rules_name_len check (char_length(name) between 1 and 120),
  constraint campaign_commission_rules_fee_bps check (fee_bps >= 0 and fee_bps <= 5000),
  constraint campaign_commission_rules_version_positive check (version >= 1)
);

create unique index if not exists campaign_commission_rules_org_version_uidx
  on public.campaign_commission_rules (organization_id, version)
  where organization_id is not null;

create unique index if not exists campaign_commission_rules_global_version_uidx
  on public.campaign_commission_rules (version)
  where organization_id is null;

create table if not exists public.campaign_commission_snapshots (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  application_id uuid references public.campaign_applications (id) on delete set null,
  participant_id uuid references public.campaign_participants (id) on delete set null,
  rule_id uuid references public.campaign_commission_rules (id) on delete set null,
  rule_version integer not null,
  fee_bps integer not null,
  base_amount_minor bigint not null,
  fee_minor bigint not null,
  currency text not null default 'INR',
  created_at timestamptz not null default timezone('utc', now()),
  constraint campaign_commission_snapshots_amounts check (
    base_amount_minor >= 0 and fee_minor >= 0
  ),
  constraint campaign_commission_snapshots_currency_inr check (currency = 'INR'),
  constraint campaign_commission_snapshots_fee_bps check (fee_bps >= 0 and fee_bps <= 5000)
);

create index if not exists campaign_commission_snapshots_campaign_idx
  on public.campaign_commission_snapshots (campaign_id);

-- ---------------------------------------------------------------------------
-- Settlements (provider-backed; no internal escrow)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_settlements (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  commission_snapshot_id uuid references public.campaign_commission_snapshots (id) on delete set null,
  beneficiary_user_id uuid references auth.users (id) on delete set null,
  amount_minor bigint not null,
  currency text not null default 'INR',
  status public.campaign_settlement_status not null default 'pending',
  provider_ref text,
  idempotency_key text not null,
  confirmed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaign_settlements_amount_positive check (amount_minor > 0),
  constraint campaign_settlements_currency_inr check (currency = 'INR'),
  constraint campaign_settlements_idem_len check (char_length(idempotency_key) between 8 and 128)
);

create unique index if not exists campaign_settlements_idem_uidx
  on public.campaign_settlements (organization_id, idempotency_key);

create index if not exists campaign_settlements_campaign_idx
  on public.campaign_settlements (campaign_id, status);

create trigger campaign_settlements_set_updated_at
  before update on public.campaign_settlements
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Completion reports (null ≠ zero for unverified metrics)
-- ---------------------------------------------------------------------------

create table if not exists public.campaign_completion_reports (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  approved_deliverables_count integer not null default 0,
  budget_spent_minor bigint,
  fees_minor bigint,
  reach bigint,
  engagements bigint,
  metric_source public.campaign_metric_source not null default 'self_reported',
  notes text,
  exported_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaign_completion_reports_counts_nonneg check (
    approved_deliverables_count >= 0
    and (budget_spent_minor is null or budget_spent_minor >= 0)
    and (fees_minor is null or fees_minor >= 0)
    and (reach is null or reach >= 0)
    and (engagements is null or engagements >= 0)
  ),
  constraint campaign_completion_reports_notes_len check (
    notes is null or char_length(notes) between 1 and 4000
  )
);

create unique index if not exists campaign_completion_reports_campaign_uidx
  on public.campaign_completion_reports (campaign_id);

create trigger campaign_completion_reports_set_updated_at
  before update on public.campaign_completion_reports
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS — tenant isolation; deny by default for anon
-- ---------------------------------------------------------------------------

alter table public.campaign_status_history enable row level security;
alter table public.campaign_status_history force row level security;

create policy campaign_status_history_select_member
  on public.campaign_status_history
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_status_history_insert_member
  on public.campaign_status_history
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

alter table public.campaign_participants enable row level security;
alter table public.campaign_participants force row level security;

create policy campaign_participants_select_member
  on public.campaign_participants
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_participants_mutate_member
  on public.campaign_participants
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_briefs enable row level security;
alter table public.campaign_briefs force row level security;

create policy campaign_briefs_select_member
  on public.campaign_briefs
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_briefs_mutate_member
  on public.campaign_briefs
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_budget_allocations enable row level security;
alter table public.campaign_budget_allocations force row level security;

create policy campaign_budget_allocations_select_member
  on public.campaign_budget_allocations
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_budget_allocations_mutate_member
  on public.campaign_budget_allocations
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_quote_snapshots enable row level security;
alter table public.campaign_quote_snapshots force row level security;

create policy campaign_quote_snapshots_select_member
  on public.campaign_quote_snapshots
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_quote_snapshots_mutate_member
  on public.campaign_quote_snapshots
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_invitations enable row level security;
alter table public.campaign_invitations force row level security;

create policy campaign_invitations_select_member
  on public.campaign_invitations
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_invitations_mutate_member
  on public.campaign_invitations
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_applications enable row level security;
alter table public.campaign_applications force row level security;

create policy campaign_applications_select_member
  on public.campaign_applications
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_applications_mutate_member
  on public.campaign_applications
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_application_history enable row level security;
alter table public.campaign_application_history force row level security;

create policy campaign_application_history_select_member
  on public.campaign_application_history
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_application_history_insert_member
  on public.campaign_application_history
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

alter table public.campaign_deliverables enable row level security;
alter table public.campaign_deliverables force row level security;

create policy campaign_deliverables_select_member
  on public.campaign_deliverables
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_deliverables_mutate_member
  on public.campaign_deliverables
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_deliverable_submissions enable row level security;
alter table public.campaign_deliverable_submissions force row level security;

create policy campaign_submissions_select_member
  on public.campaign_deliverable_submissions
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_submissions_mutate_member
  on public.campaign_deliverable_submissions
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_timeline_events enable row level security;
alter table public.campaign_timeline_events force row level security;

create policy campaign_timeline_events_select_member
  on public.campaign_timeline_events
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_timeline_events_insert_member
  on public.campaign_timeline_events
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

alter table public.campaign_threads enable row level security;
alter table public.campaign_threads force row level security;

create policy campaign_threads_select_member
  on public.campaign_threads
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_threads_mutate_member
  on public.campaign_threads
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_messages enable row level security;
alter table public.campaign_messages force row level security;

create policy campaign_messages_select_member
  on public.campaign_messages
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_messages_insert_member
  on public.campaign_messages
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

alter table public.campaign_message_reports enable row level security;
alter table public.campaign_message_reports force row level security;

create policy campaign_message_reports_select_member
  on public.campaign_message_reports
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_message_reports_insert_member
  on public.campaign_message_reports
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

alter table public.campaign_commission_rules enable row level security;
alter table public.campaign_commission_rules force row level security;

create policy campaign_commission_rules_select_member
  on public.campaign_commission_rules
  for select
  to authenticated
  using (
    organization_id is null
    or public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

create policy campaign_commission_rules_admin_write
  on public.campaign_commission_rules
  for all
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

alter table public.campaign_commission_snapshots enable row level security;
alter table public.campaign_commission_snapshots force row level security;

create policy campaign_commission_snapshots_select_member
  on public.campaign_commission_snapshots
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_commission_snapshots_mutate_member
  on public.campaign_commission_snapshots
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_settlements enable row level security;
alter table public.campaign_settlements force row level security;

create policy campaign_settlements_select_member
  on public.campaign_settlements
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_settlements_mutate_member
  on public.campaign_settlements
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.campaign_completion_reports enable row level security;
alter table public.campaign_completion_reports force row level security;

create policy campaign_completion_reports_select_member
  on public.campaign_completion_reports
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaign_completion_reports_mutate_member
  on public.campaign_completion_reports
  for all
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

-- Ensure campaigns_live flag row exists (fail-closed)
insert into public.platform_feature_flags (key, enabled, description)
values (
  'campaigns_live',
  false,
  'Campaign management live actions'
)
on conflict (key) do nothing;
