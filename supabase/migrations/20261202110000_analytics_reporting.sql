-- Growexa SCRUM-21: analytics events, report snapshots, deliveries
-- Live GA4/Meta/email remain fail-closed in app gates (no secrets here).

create type public.analytics_metric_provenance as enum ('verified', 'estimated', 'unavailable');

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  schema_version integer not null default 1,
  name text not null,
  occurred_at timestamptz not null,
  ingested_at timestamptz not null default timezone('utc', now()),
  retention_until timestamptz not null,
  actor_user_id uuid references auth.users (id) on delete set null,
  session_hash text,
  properties jsonb not null default '{}'::jsonb,
  constraint analytics_events_schema_pos check (schema_version >= 1),
  constraint analytics_events_name_len check (char_length(name) between 1 and 80),
  constraint analytics_events_session_hash_len
    check (session_hash is null or char_length(session_hash) between 8 and 128),
  constraint analytics_events_retention_after check (retention_until > occurred_at)
);

create unique index if not exists analytics_events_org_event_uidx
  on public.analytics_events (organization_id, event_id);

create index if not exists analytics_events_org_occurred_idx
  on public.analytics_events (organization_id, occurred_at desc);

create index if not exists analytics_events_retention_idx
  on public.analytics_events (retention_until);

alter table public.analytics_events enable row level security;
alter table public.analytics_events force row level security;

create policy analytics_events_select_member
  on public.analytics_events for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy analytics_events_insert_member
  on public.analytics_events for insert to authenticated
  with check (
    public.is_org_member(organization_id)
    and (
      actor_user_id is null
      or actor_user_id = auth.uid()
      or public.current_org_role(organization_id) in ('owner', 'admin')
    )
  );

create policy analytics_events_deny_update
  on public.analytics_events for update to authenticated
  using (false);

create policy analytics_events_deny_delete
  on public.analytics_events for delete to authenticated
  using (false);

create table if not exists public.analytics_report_snapshots (
  id text primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  period_key text not null,
  timezone text not null,
  metrics jsonb not null default '[]'::jsonb,
  source_labels text[] not null default '{}',
  generated_at timestamptz not null default timezone('utc', now()),
  constraint analytics_report_period_len check (char_length(period_key) between 8 and 120),
  constraint analytics_report_tz_len check (char_length(timezone) between 1 and 64)
);

create unique index if not exists analytics_report_org_period_uidx
  on public.analytics_report_snapshots (organization_id, period_key);

alter table public.analytics_report_snapshots enable row level security;
alter table public.analytics_report_snapshots force row level security;

create policy analytics_report_select_member
  on public.analytics_report_snapshots for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy analytics_report_insert_admin
  on public.analytics_report_snapshots for insert to authenticated
  with check (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy analytics_report_deny_update
  on public.analytics_report_snapshots for update to authenticated
  using (false);

create policy analytics_report_deny_delete
  on public.analytics_report_snapshots for delete to authenticated
  using (false);

create table if not exists public.analytics_report_deliveries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  report_id text not null references public.analytics_report_snapshots (id) on delete cascade,
  recipient_user_id uuid not null references auth.users (id) on delete cascade,
  status text not null,
  idempotency_key text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint analytics_delivery_status_check
    check (status in ('queued', 'sent', 'suppressed', 'denied', 'failed')),
  constraint analytics_delivery_idem_len check (char_length(idempotency_key) between 8 and 200)
);

create unique index if not exists analytics_delivery_idem_uidx
  on public.analytics_report_deliveries (organization_id, idempotency_key);

create index if not exists analytics_delivery_org_report_idx
  on public.analytics_report_deliveries (organization_id, report_id);

alter table public.analytics_report_deliveries enable row level security;
alter table public.analytics_report_deliveries force row level security;

create policy analytics_delivery_select_member
  on public.analytics_report_deliveries for select to authenticated
  using (
    public.is_org_member(organization_id)
    and (
      recipient_user_id = auth.uid()
      or public.current_org_role(organization_id) in ('owner', 'admin')
      or public.is_platform_admin()
    )
  );

create policy analytics_delivery_insert_admin
  on public.analytics_report_deliveries for insert to authenticated
  with check (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy analytics_delivery_deny_update
  on public.analytics_report_deliveries for update to authenticated
  using (false);

create policy analytics_delivery_deny_delete
  on public.analytics_report_deliveries for delete to authenticated
  using (false);

-- Explicit agency→client analytics grants (SCRUM-254)
create table if not exists public.analytics_client_grants (
  id uuid primary key default gen_random_uuid(),
  agency_organization_id uuid not null references public.organizations (id) on delete cascade,
  client_organization_id uuid not null references public.organizations (id) on delete cascade,
  granted_by_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  revoked_at timestamptz,
  constraint analytics_grant_distinct check (agency_organization_id <> client_organization_id)
);

create unique index if not exists analytics_client_grants_active_uidx
  on public.analytics_client_grants (agency_organization_id, client_organization_id)
  where revoked_at is null;

alter table public.analytics_client_grants enable row level security;
alter table public.analytics_client_grants force row level security;

create policy analytics_grants_select_agency
  on public.analytics_client_grants for select to authenticated
  using (
    public.is_org_member(agency_organization_id)
    or public.is_org_member(client_organization_id)
    or public.is_platform_admin()
  );

create policy analytics_grants_insert_agency_admin
  on public.analytics_client_grants for insert to authenticated
  with check (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy analytics_grants_update_agency_admin
  on public.analytics_client_grants for update to authenticated
  using (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy analytics_grants_deny_delete
  on public.analytics_client_grants for delete to authenticated
  using (false);
