-- Growexa SCRUM-20 / T-217..T-226: Agency Management
-- Explicit agency↔client links, team invites, client-scoped permissions,
-- approvals, tasks, reports, branding, quota snapshots.
-- Live mutations require app agencyClientsLive + Supabase; no invented clients/metrics.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.agency_client_link_status as enum ('active', 'revoked');

create type public.agency_team_role as enum ('owner', 'manager', 'staff');

create type public.agency_invitation_status as enum (
  'pending',
  'accepted',
  'expired',
  'revoked',
  'canceled'
);

create type public.agency_task_status as enum (
  'todo',
  'in_progress',
  'blocked',
  'done',
  'canceled'
);

create type public.agency_approval_status as enum (
  'pending',
  'approved',
  'rejected',
  'superseded',
  'canceled'
);

-- ---------------------------------------------------------------------------
-- Workspace settings (T-217)
-- ---------------------------------------------------------------------------

create table if not exists public.agency_workspace_settings (
  agency_organization_id uuid primary key references public.organizations (id) on delete cascade,
  display_name text,
  timezone text not null default 'Asia/Kolkata',
  default_currency text not null default 'INR',
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agency_workspace_display_name_len check (
    display_name is null or char_length(display_name) between 1 and 160
  ),
  constraint agency_workspace_timezone_len check (char_length(timezone) between 1 and 64),
  constraint agency_workspace_currency_chk check (default_currency = 'INR'),
  constraint agency_workspace_notes_len check (
    notes is null or char_length(notes) between 1 and 4000
  )
);

create trigger agency_workspace_settings_set_updated_at
  before update on public.agency_workspace_settings
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Explicit agency↔client relationships (T-218)
-- ---------------------------------------------------------------------------

create table if not exists public.agency_client_links (
  id uuid primary key default gen_random_uuid(),
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  client_organization_id uuid not null references public.organizations (id) on delete cascade,
  status public.agency_client_link_status not null default 'active',
  display_name text,
  created_by_user_id uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  revoked_by_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agency_client_links_distinct check (
    agency_organization_id <> client_organization_id
  ),
  constraint agency_client_links_display_name_len check (
    display_name is null or char_length(display_name) between 1 and 160
  ),
  constraint agency_client_links_revoke_consistency check (
    (status = 'active' and revoked_at is null)
    or (status = 'revoked' and revoked_at is not null)
  )
);

create unique index if not exists agency_client_links_active_uidx
  on public.agency_client_links (agency_organization_id, client_organization_id)
  where status = 'active' and revoked_at is null;

create index if not exists agency_client_links_agency_idx
  on public.agency_client_links (agency_organization_id, status);

create index if not exists agency_client_links_client_idx
  on public.agency_client_links (client_organization_id, status);

create trigger agency_client_links_set_updated_at
  before update on public.agency_client_links
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Team invitations (T-219) — single-use, expiring
-- ---------------------------------------------------------------------------

create table if not exists public.agency_team_invitations (
  id uuid primary key default gen_random_uuid(),
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  email text not null,
  team_role public.agency_team_role not null default 'staff',
  status public.agency_invitation_status not null default 'pending',
  token_hash text not null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by_user_id uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  created_by_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agency_team_invitations_email_len check (char_length(email) between 3 and 320),
  constraint agency_team_invitations_token_len check (char_length(token_hash) = 64),
  constraint agency_team_invitations_single_use check (
    accepted_at is null or accepted_by_user_id is not null
  )
);

create unique index if not exists agency_team_invitations_token_uidx
  on public.agency_team_invitations (token_hash);

create index if not exists agency_team_invitations_org_status_idx
  on public.agency_team_invitations (agency_organization_id, status);

create index if not exists agency_team_invitations_email_idx
  on public.agency_team_invitations (agency_organization_id, lower(email));

create trigger agency_team_invitations_set_updated_at
  before update on public.agency_team_invitations
  for each row
  execute function public.set_updated_at();

-- Membership change audit (append-only)
create table if not exists public.agency_membership_audit (
  id uuid primary key default gen_random_uuid(),
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  subject_user_id uuid references auth.users (id) on delete set null,
  subject_email text,
  action text not null,
  from_role text,
  to_role text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint agency_membership_audit_action_len check (char_length(action) between 1 and 64)
);

create index if not exists agency_membership_audit_org_idx
  on public.agency_membership_audit (agency_organization_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Client-scoped permissions (T-220) — default deny
-- ---------------------------------------------------------------------------

create table if not exists public.agency_client_permissions (
  id uuid primary key default gen_random_uuid(),
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  client_organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  team_role public.agency_team_role not null default 'staff',
  granted_by_user_id uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agency_client_permissions_distinct check (
    agency_organization_id <> client_organization_id
  )
);

create unique index if not exists agency_client_permissions_active_uidx
  on public.agency_client_permissions (
    agency_organization_id,
    client_organization_id,
    user_id
  )
  where revoked_at is null;

create index if not exists agency_client_permissions_user_idx
  on public.agency_client_permissions (user_id)
  where revoked_at is null;

create trigger agency_client_permissions_set_updated_at
  before update on public.agency_client_permissions
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Helpers — explicit link + client-scoped permission (default deny)
-- ---------------------------------------------------------------------------

create or replace function public.is_agency_client_linked(
  p_agency_organization_id uuid,
  p_client_organization_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.agency_client_links l
    where l.agency_organization_id = p_agency_organization_id
      and l.client_organization_id = p_client_organization_id
      and l.status = 'active'
      and l.revoked_at is null
  );
$$;

revoke all on function public.is_agency_client_linked(uuid, uuid) from public;
grant execute on function public.is_agency_client_linked(uuid, uuid) to authenticated;

create or replace function public.has_agency_client_access(
  p_agency_organization_id uuid,
  p_client_organization_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_platform_admin()
    or (
      public.is_org_member(p_agency_organization_id)
      and public.is_agency_client_linked(p_agency_organization_id, p_client_organization_id)
      and exists (
        select 1
        from public.agency_client_permissions p
        where p.agency_organization_id = p_agency_organization_id
          and p.client_organization_id = p_client_organization_id
          and p.user_id = auth.uid()
          and p.revoked_at is null
      )
    )
    or public.is_org_member(p_client_organization_id);
$$;

revoke all on function public.has_agency_client_access(uuid, uuid) from public;
grant execute on function public.has_agency_client_access(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Multi-client dashboard aggregates stay computed in app — no seed metrics.
-- Client approval workflow (T-222)
-- ---------------------------------------------------------------------------

create table if not exists public.agency_approval_requests (
  id uuid primary key default gen_random_uuid(),
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  client_organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  asset_ref text,
  version integer not null default 1,
  status public.agency_approval_status not null default 'pending',
  requested_by_user_id uuid references auth.users (id) on delete set null,
  reviewer_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agency_approval_title_len check (char_length(title) between 1 and 200),
  constraint agency_approval_asset_ref_len check (
    asset_ref is null or char_length(asset_ref) between 1 and 500
  ),
  constraint agency_approval_version_pos check (version >= 1)
);

create index if not exists agency_approval_requests_org_idx
  on public.agency_approval_requests (agency_organization_id, status);

create index if not exists agency_approval_requests_client_idx
  on public.agency_approval_requests (client_organization_id, status);

create trigger agency_approval_requests_set_updated_at
  before update on public.agency_approval_requests
  for each row
  execute function public.set_updated_at();

create table if not exists public.agency_approval_decisions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.agency_approval_requests (id) on delete cascade,
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  client_organization_id uuid not null references public.organizations (id) on delete cascade,
  version integer not null,
  decision public.agency_approval_status not null,
  decided_by_user_id uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint agency_approval_decisions_version_pos check (version >= 1),
  constraint agency_approval_decisions_decision_chk check (
    decision in ('approved', 'rejected', 'canceled')
  ),
  constraint agency_approval_decisions_note_len check (
    note is null or char_length(note) between 1 and 2000
  )
);

create index if not exists agency_approval_decisions_request_idx
  on public.agency_approval_decisions (request_id, version desc);

-- ---------------------------------------------------------------------------
-- Agency tasks (T-223)
-- ---------------------------------------------------------------------------

create table if not exists public.agency_tasks (
  id uuid primary key default gen_random_uuid(),
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  client_organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  description text,
  status public.agency_task_status not null default 'todo',
  assignee_user_id uuid references auth.users (id) on delete set null,
  due_at timestamptz,
  created_by_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agency_tasks_title_len check (char_length(title) between 1 and 200),
  constraint agency_tasks_description_len check (
    description is null or char_length(description) between 1 and 4000
  )
);

create index if not exists agency_tasks_org_status_idx
  on public.agency_tasks (agency_organization_id, status);

create index if not exists agency_tasks_client_idx
  on public.agency_tasks (client_organization_id, status);

create index if not exists agency_tasks_assignee_idx
  on public.agency_tasks (assignee_user_id)
  where assignee_user_id is not null;

create trigger agency_tasks_set_updated_at
  before update on public.agency_tasks
  for each row
  execute function public.set_updated_at();

create table if not exists public.agency_task_activity (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.agency_tasks (id) on delete cascade,
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  from_status text,
  to_status text,
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint agency_task_activity_action_len check (char_length(action) between 1 and 64)
);

create index if not exists agency_task_activity_task_idx
  on public.agency_task_activity (task_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Client reporting (T-224) + white-label branding (T-225)
-- ---------------------------------------------------------------------------

create table if not exists public.agency_client_reports (
  id uuid primary key default gen_random_uuid(),
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  client_organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  period_start date,
  period_end date,
  source_label text not null default 'self_reported',
  metrics jsonb,
  exported_at timestamptz,
  created_by_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agency_client_reports_title_len check (char_length(title) between 1 and 200),
  constraint agency_client_reports_source_len check (char_length(source_label) between 1 and 64),
  constraint agency_client_reports_period_chk check (
    period_start is null
    or period_end is null
    or period_end >= period_start
  )
);

create index if not exists agency_client_reports_org_idx
  on public.agency_client_reports (agency_organization_id, created_at desc);

create trigger agency_client_reports_set_updated_at
  before update on public.agency_client_reports
  for each row
  execute function public.set_updated_at();

create table if not exists public.agency_branding (
  agency_organization_id uuid primary key references public.organizations (id) on delete cascade,
  logo_storage_path text,
  primary_color text,
  accent_color text,
  disclosure_text text not null default 'Prepared by Growexa for authorized client review.',
  white_label_enabled boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agency_branding_logo_len check (
    logo_storage_path is null or char_length(logo_storage_path) between 1 and 500
  ),
  constraint agency_branding_primary_color_chk check (
    primary_color is null or primary_color ~ '^#[0-9A-Fa-f]{6}$'
  ),
  constraint agency_branding_accent_color_chk check (
    accent_color is null or accent_color ~ '^#[0-9A-Fa-f]{6}$'
  ),
  constraint agency_branding_disclosure_len check (
    char_length(disclosure_text) between 1 and 1000
  )
);

create trigger agency_branding_set_updated_at
  before update on public.agency_branding
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Billing / client+seat limits (T-226) — atomic quota snapshots
-- ---------------------------------------------------------------------------

create table if not exists public.agency_quota_snapshots (
  agency_organization_id uuid primary key references public.organizations (id) on delete cascade,
  clients_used integer not null default 0,
  seats_used integer not null default 0,
  clients_limit integer not null default 3,
  seats_limit integer not null default 3,
  plan_code text,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint agency_quota_clients_nonneg check (clients_used >= 0 and clients_limit >= 0),
  constraint agency_quota_seats_nonneg check (seats_used >= 0 and seats_limit >= 0)
);

create trigger agency_quota_snapshots_set_updated_at
  before update on public.agency_quota_snapshots
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS — tenant isolation; deny by default for anon
-- ---------------------------------------------------------------------------

alter table public.agency_workspace_settings enable row level security;
alter table public.agency_workspace_settings force row level security;

create policy agency_workspace_settings_select_member
  on public.agency_workspace_settings for select to authenticated
  using (
    public.is_org_member(agency_organization_id) or public.is_platform_admin()
  );

create policy agency_workspace_settings_mutate_admin
  on public.agency_workspace_settings for all to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

alter table public.agency_client_links enable row level security;
alter table public.agency_client_links force row level security;

create policy agency_client_links_select
  on public.agency_client_links for select to authenticated
  using (
    public.is_org_member(agency_organization_id)
    or public.is_org_member(client_organization_id)
    or public.is_platform_admin()
  );

create policy agency_client_links_mutate_admin
  on public.agency_client_links for all to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

alter table public.agency_team_invitations enable row level security;
alter table public.agency_team_invitations force row level security;

create policy agency_team_invitations_select_admin
  on public.agency_team_invitations for select to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy agency_team_invitations_mutate_admin
  on public.agency_team_invitations for all to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

alter table public.agency_membership_audit enable row level security;
alter table public.agency_membership_audit force row level security;

create policy agency_membership_audit_select_admin
  on public.agency_membership_audit for select to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy agency_membership_audit_insert_admin
  on public.agency_membership_audit for insert to authenticated
  with check (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy agency_membership_audit_deny_update
  on public.agency_membership_audit for update to authenticated
  using (false);

create policy agency_membership_audit_deny_delete
  on public.agency_membership_audit for delete to authenticated
  using (false);

alter table public.agency_client_permissions enable row level security;
alter table public.agency_client_permissions force row level security;

create policy agency_client_permissions_select
  on public.agency_client_permissions for select to authenticated
  using (
    public.is_org_member(agency_organization_id)
    or user_id = auth.uid()
    or public.is_platform_admin()
  );

create policy agency_client_permissions_mutate_admin
  on public.agency_client_permissions for all to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

alter table public.agency_approval_requests enable row level security;
alter table public.agency_approval_requests force row level security;

create policy agency_approval_requests_select
  on public.agency_approval_requests for select to authenticated
  using (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  );

create policy agency_approval_requests_mutate
  on public.agency_approval_requests for all to authenticated
  using (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  );

alter table public.agency_approval_decisions enable row level security;
alter table public.agency_approval_decisions force row level security;

create policy agency_approval_decisions_select
  on public.agency_approval_decisions for select to authenticated
  using (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  );

create policy agency_approval_decisions_insert
  on public.agency_approval_decisions for insert to authenticated
  with check (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  );

create policy agency_approval_decisions_deny_update
  on public.agency_approval_decisions for update to authenticated
  using (false);

create policy agency_approval_decisions_deny_delete
  on public.agency_approval_decisions for delete to authenticated
  using (false);

alter table public.agency_tasks enable row level security;
alter table public.agency_tasks force row level security;

create policy agency_tasks_select
  on public.agency_tasks for select to authenticated
  using (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  );

create policy agency_tasks_mutate
  on public.agency_tasks for all to authenticated
  using (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  );

alter table public.agency_task_activity enable row level security;
alter table public.agency_task_activity force row level security;

create policy agency_task_activity_select
  on public.agency_task_activity for select to authenticated
  using (
    public.is_org_member(agency_organization_id) or public.is_platform_admin()
  );

create policy agency_task_activity_insert
  on public.agency_task_activity for insert to authenticated
  with check (
    public.is_org_member(agency_organization_id) or public.is_platform_admin()
  );

create policy agency_task_activity_deny_update
  on public.agency_task_activity for update to authenticated
  using (false);

create policy agency_task_activity_deny_delete
  on public.agency_task_activity for delete to authenticated
  using (false);

alter table public.agency_client_reports enable row level security;
alter table public.agency_client_reports force row level security;

create policy agency_client_reports_select
  on public.agency_client_reports for select to authenticated
  using (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  );

create policy agency_client_reports_mutate
  on public.agency_client_reports for all to authenticated
  using (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.has_agency_client_access(agency_organization_id, client_organization_id)
    or public.is_platform_admin()
  );

alter table public.agency_branding enable row level security;
alter table public.agency_branding force row level security;

create policy agency_branding_select_member
  on public.agency_branding for select to authenticated
  using (
    public.is_org_member(agency_organization_id) or public.is_platform_admin()
  );

create policy agency_branding_mutate_admin
  on public.agency_branding for all to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

alter table public.agency_quota_snapshots enable row level security;
alter table public.agency_quota_snapshots force row level security;

create policy agency_quota_snapshots_select_admin
  on public.agency_quota_snapshots for select to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy agency_quota_snapshots_mutate_admin
  on public.agency_quota_snapshots for all to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );
