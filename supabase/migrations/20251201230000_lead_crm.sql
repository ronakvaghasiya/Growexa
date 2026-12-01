-- Growexa SCRUM-12 / T-110: Lead CRM extensions (stages, follow-ups, activity, ingest)

-- Extend leads with pilot CRM fields (score/AI nullable — never invent metrics in app layer)
alter table public.leads
  add column if not exists next_action text,
  add column if not exists next_action_due_at timestamptz,
  add column if not exists consent_at timestamptz,
  add column if not exists consent_source text,
  add column if not exists external_id text,
  add column if not exists score integer,
  add column if not exists score_breakdown jsonb not null default '{}'::jsonb,
  add column if not exists ai_qualification jsonb,
  add column if not exists ai_qualification_override text,
  add column if not exists contacted_at timestamptz,
  add column if not exists email_suppressed boolean not null default false;

alter table public.leads
  drop constraint if exists leads_next_action_len;
alter table public.leads
  add constraint leads_next_action_len
  check (next_action is null or char_length(next_action) <= 240);

alter table public.leads
  drop constraint if exists leads_consent_source_len;
alter table public.leads
  add constraint leads_consent_source_len
  check (consent_source is null or char_length(consent_source) <= 80);

alter table public.leads
  drop constraint if exists leads_external_id_len;
alter table public.leads
  add constraint leads_external_id_len
  check (external_id is null or char_length(external_id) <= 160);

alter table public.leads
  drop constraint if exists leads_score_bounds;
alter table public.leads
  add constraint leads_score_bounds
  check (score is null or (score >= 0 and score <= 100));

alter table public.leads
  drop constraint if exists leads_ai_override_len;
alter table public.leads
  add constraint leads_ai_override_len
  check (ai_qualification_override is null or char_length(ai_qualification_override) <= 40);

create unique index if not exists leads_org_external_id_uidx
  on public.leads (organization_id, external_id)
  where external_id is not null;

create index if not exists leads_org_due_idx
  on public.leads (organization_id, next_action_due_at)
  where next_action_due_at is not null;

create index if not exists leads_org_owner_status_idx
  on public.leads (organization_id, owner_user_id, status);

-- Append-only activity / notes timeline
create table if not exists public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  lead_id uuid not null references public.leads (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  event_type text not null,
  body text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint lead_activities_event_type_len check (char_length(event_type) between 1 and 80),
  constraint lead_activities_body_len check (body is null or char_length(body) <= 4000)
);

create index if not exists lead_activities_lead_created_idx
  on public.lead_activities (lead_id, created_at desc);
create index if not exists lead_activities_org_created_idx
  on public.lead_activities (organization_id, created_at desc);

-- Follow-up reminders (idempotent delivery tracked separately)
create type public.follow_up_status as enum (
  'pending',
  'due',
  'completed',
  'cancelled',
  'overdue'
);

create table if not exists public.lead_follow_ups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  lead_id uuid not null references public.leads (id) on delete cascade,
  assignee_user_id uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  title text not null,
  due_at timestamptz not null,
  timezone text not null default 'UTC',
  status public.follow_up_status not null default 'pending',
  completed_at timestamptz,
  reminder_key text not null,
  reminder_attempts integer not null default 0,
  last_reminded_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint lead_follow_ups_title_len check (char_length(title) between 1 and 200),
  constraint lead_follow_ups_tz_len check (char_length(timezone) between 1 and 64),
  constraint lead_follow_ups_reminder_key_len check (char_length(reminder_key) between 1 and 160),
  constraint lead_follow_ups_attempts_nonneg check (reminder_attempts >= 0 and reminder_attempts <= 10)
);

create unique index if not exists lead_follow_ups_reminder_key_uidx
  on public.lead_follow_ups (organization_id, reminder_key);

create index if not exists lead_follow_ups_org_due_idx
  on public.lead_follow_ups (organization_id, due_at, status);

create index if not exists lead_follow_ups_assignee_idx
  on public.lead_follow_ups (assignee_user_id, due_at)
  where status in ('pending', 'due', 'overdue');

create trigger lead_follow_ups_set_updated_at
  before update on public.lead_follow_ups
  for each row
  execute function public.set_updated_at();

-- Assignment history (concurrent-safe audit of owner changes)
create table if not exists public.lead_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  lead_id uuid not null references public.leads (id) on delete cascade,
  from_user_id uuid references auth.users (id) on delete set null,
  to_user_id uuid references auth.users (id) on delete set null,
  assigned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists lead_assignments_lead_created_idx
  on public.lead_assignments (lead_id, created_at desc);

-- Ingest credentials (store hash only — never plaintext secrets)
create table if not exists public.lead_ingest_credentials (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  secret_hash text not null,
  active boolean not null default true,
  rate_limit_per_minute integer not null default 60,
  last_used_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint lead_ingest_name_len check (char_length(name) between 1 and 80),
  constraint lead_ingest_hash_len check (char_length(secret_hash) = 64),
  constraint lead_ingest_rate_bounds check (rate_limit_per_minute between 1 and 600)
);

create index if not exists lead_ingest_org_active_idx
  on public.lead_ingest_credentials (organization_id, active);

-- Idempotency ledger for public ingest
create table if not exists public.lead_ingest_receipts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  idempotency_key text not null,
  lead_id uuid references public.leads (id) on delete set null,
  request_hash text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint lead_ingest_receipts_key_len check (char_length(idempotency_key) between 1 and 160),
  constraint lead_ingest_receipts_hash_len check (char_length(request_hash) between 1 and 128)
);

create unique index if not exists lead_ingest_receipts_uidx
  on public.lead_ingest_receipts (organization_id, idempotency_key);

-- Follow-up email delivery log (provider optional / gated)
create type public.email_delivery_status as enum (
  'queued',
  'sent',
  'failed',
  'suppressed',
  'skipped'
);

create table if not exists public.lead_email_deliveries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  lead_id uuid not null references public.leads (id) on delete cascade,
  follow_up_id uuid references public.lead_follow_ups (id) on delete set null,
  template_key text not null,
  to_email text not null,
  status public.email_delivery_status not null default 'queued',
  provider text,
  provider_message_id text,
  error_code text,
  attempt integer not null default 1,
  created_at timestamptz not null default timezone('utc', now()),
  constraint lead_email_template_len check (char_length(template_key) between 1 and 80),
  constraint lead_email_to_len check (char_length(to_email) between 3 and 320),
  constraint lead_email_attempt_bounds check (attempt between 1 and 10)
);

create index if not exists lead_email_deliveries_org_created_idx
  on public.lead_email_deliveries (organization_id, created_at desc);

-- AI usage accounting (no invented pricing)
create table if not exists public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete set null,
  actor_user_id uuid references auth.users (id) on delete set null,
  feature text not null,
  model text,
  input_tokens integer,
  output_tokens integer,
  status text not null,
  error_code text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ai_usage_feature_len check (char_length(feature) between 1 and 80),
  constraint ai_usage_status_len check (char_length(status) between 1 and 40),
  constraint ai_usage_tokens_nonneg check (
    (input_tokens is null or input_tokens >= 0)
    and (output_tokens is null or output_tokens >= 0)
  )
);

create index if not exists ai_usage_org_created_idx
  on public.ai_usage_events (organization_id, created_at desc);

-- n8n / automation outbound receipts (gated until keys + approval)
create table if not exists public.automation_dispatches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete set null,
  workflow_key text not null,
  request_hash text not null,
  status text not null,
  attempt integer not null default 1,
  created_at timestamptz not null default timezone('utc', now()),
  constraint automation_workflow_len check (char_length(workflow_key) between 1 and 80),
  constraint automation_status_len check (char_length(status) between 1 and 40),
  constraint automation_attempt_bounds check (attempt between 1 and 10)
);

create unique index if not exists automation_dispatches_replay_uidx
  on public.automation_dispatches (organization_id, workflow_key, request_hash);

-- RLS
alter table public.lead_activities enable row level security;
alter table public.lead_activities force row level security;

create policy lead_activities_select_member
  on public.lead_activities for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy lead_activities_insert_member
  on public.lead_activities for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy lead_activities_deny_update
  on public.lead_activities for update to authenticated
  using (false);

create policy lead_activities_deny_delete
  on public.lead_activities for delete to authenticated
  using (false);

alter table public.lead_follow_ups enable row level security;
alter table public.lead_follow_ups force row level security;

create policy lead_follow_ups_select_member
  on public.lead_follow_ups for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy lead_follow_ups_insert_member
  on public.lead_follow_ups for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy lead_follow_ups_update_member
  on public.lead_follow_ups for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy lead_follow_ups_delete_owner_admin
  on public.lead_follow_ups for delete to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

alter table public.lead_assignments enable row level security;
alter table public.lead_assignments force row level security;

create policy lead_assignments_select_member
  on public.lead_assignments for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy lead_assignments_insert_member
  on public.lead_assignments for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy lead_assignments_deny_mutate
  on public.lead_assignments for update to authenticated
  using (false);

create policy lead_assignments_deny_delete
  on public.lead_assignments for delete to authenticated
  using (false);

alter table public.lead_ingest_credentials enable row level security;
alter table public.lead_ingest_credentials force row level security;

create policy lead_ingest_select_owner_admin
  on public.lead_ingest_credentials for select to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy lead_ingest_insert_owner_admin
  on public.lead_ingest_credentials for insert to authenticated
  with check (public.current_org_role(organization_id) in ('owner', 'admin'));

create policy lead_ingest_update_owner_admin
  on public.lead_ingest_credentials for update to authenticated
  using (public.current_org_role(organization_id) in ('owner', 'admin'))
  with check (public.current_org_role(organization_id) in ('owner', 'admin'));

create policy lead_ingest_delete_owner_admin
  on public.lead_ingest_credentials for delete to authenticated
  using (public.current_org_role(organization_id) in ('owner', 'admin'));

alter table public.lead_ingest_receipts enable row level security;
alter table public.lead_ingest_receipts force row level security;

create policy lead_ingest_receipts_select_owner_admin
  on public.lead_ingest_receipts for select to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy lead_ingest_receipts_deny_client_write
  on public.lead_ingest_receipts for insert to authenticated
  with check (false);

alter table public.lead_email_deliveries enable row level security;
alter table public.lead_email_deliveries force row level security;

create policy lead_email_select_member
  on public.lead_email_deliveries for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy lead_email_deny_client_write
  on public.lead_email_deliveries for insert to authenticated
  with check (false);

alter table public.ai_usage_events enable row level security;
alter table public.ai_usage_events force row level security;

create policy ai_usage_select_owner_admin
  on public.ai_usage_events for select to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy ai_usage_deny_client_write
  on public.ai_usage_events for insert to authenticated
  with check (false);

alter table public.automation_dispatches enable row level security;
alter table public.automation_dispatches force row level security;

create policy automation_select_owner_admin
  on public.automation_dispatches for select to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy automation_deny_client_write
  on public.automation_dispatches for insert to authenticated
  with check (false);
