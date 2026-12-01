-- Growexa SCRUM-71 (T-047): least-privilege RLS — deny anonymous + cross-tenant by default

-- Organizations
alter table public.organizations enable row level security;
alter table public.organizations force row level security;

create policy organizations_select_member
  on public.organizations
  for select
  to authenticated
  using (public.is_org_member(id) or public.is_platform_admin());

-- Inserts only via security-definer onboarding RPC (no direct client insert)
create policy organizations_deny_insert
  on public.organizations
  for insert
  to authenticated
  with check (false);

create policy organizations_update_owner_admin
  on public.organizations
  for update
  to authenticated
  using (
    public.current_org_role(id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy organizations_deny_delete
  on public.organizations
  for delete
  to authenticated
  using (false);

-- Memberships
alter table public.organization_memberships enable row level security;
alter table public.organization_memberships force row level security;

create policy memberships_select_same_org
  on public.organization_memberships
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or user_id = auth.uid()
    or public.is_platform_admin()
  );

create policy memberships_deny_insert
  on public.organization_memberships
  for insert
  to authenticated
  with check (false);

create policy memberships_update_owner_admin
  on public.organization_memberships
  for update
  to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy memberships_deny_delete
  on public.organization_memberships
  for delete
  to authenticated
  using (false);

-- Platform admins: readable by self only; no client writes
alter table public.platform_admins enable row level security;
alter table public.platform_admins force row level security;

create policy platform_admins_select_self
  on public.platform_admins
  for select
  to authenticated
  using (user_id = auth.uid() and revoked_at is null);

create policy platform_admins_deny_write
  on public.platform_admins
  for all
  to authenticated
  using (false)
  with check (false);

-- Leads (tenant-owned)
alter table public.leads enable row level security;
alter table public.leads force row level security;

create policy leads_select_member
  on public.leads
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy leads_insert_member
  on public.leads
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

create policy leads_update_member
  on public.leads
  for update
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy leads_delete_owner_admin
  on public.leads
  for delete
  to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

-- Campaigns
alter table public.campaigns enable row level security;
alter table public.campaigns force row level security;

create policy campaigns_select_member
  on public.campaigns
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaigns_insert_member
  on public.campaigns
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

create policy campaigns_update_member
  on public.campaigns
  for update
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy campaigns_delete_owner_admin
  on public.campaigns
  for delete
  to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

-- Creators
alter table public.creators enable row level security;
alter table public.creators force row level security;

create policy creators_select_member
  on public.creators
  for select
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy creators_insert_member
  on public.creators
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

create policy creators_update_member
  on public.creators
  for update
  to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy creators_delete_owner_admin
  on public.creators
  for delete
  to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

-- Audit logs: members can read own org; inserts via service role / definer only
alter table public.audit_logs enable row level security;
alter table public.audit_logs force row level security;

create policy audit_logs_select_member
  on public.audit_logs
  for select
  to authenticated
  using (
    (organization_id is not null and public.is_org_member(organization_id))
    or public.is_platform_admin()
  );

create policy audit_logs_deny_insert
  on public.audit_logs
  for insert
  to authenticated
  with check (false);

create policy audit_logs_deny_update
  on public.audit_logs
  for update
  to authenticated
  using (false)
  with check (false);

create policy audit_logs_deny_delete
  on public.audit_logs
  for delete
  to authenticated
  using (false);

-- Explicit: anon has no policies → denied on all RLS tables
