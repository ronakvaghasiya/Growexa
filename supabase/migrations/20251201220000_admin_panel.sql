-- Growexa SCRUM-11: Super Admin Panel foundations
-- Pilot status, admin roles, feature flags, audit outcome, privileged RPCs.

create type public.organization_status as enum ('active', 'paused', 'disabled');
create type public.platform_admin_role as enum ('super_admin', 'support', 'moderation', 'finance');
create type public.audit_outcome as enum ('success', 'denied', 'failure');

alter table public.organizations
  add column if not exists status public.organization_status not null default 'active';

create index if not exists organizations_status_idx on public.organizations (status);

alter table public.platform_admins
  add column if not exists admin_role public.platform_admin_role not null default 'super_admin';

alter table public.audit_logs
  add column if not exists outcome public.audit_outcome not null default 'success';

create index if not exists audit_logs_action_created_idx
  on public.audit_logs (action, created_at desc);

create table if not exists public.platform_feature_flags (
  key text primary key,
  enabled boolean not null default false,
  description text,
  version integer not null default 1,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint platform_feature_flags_key_format check (key ~ '^[a-z][a-z0-9_]{1,63}$'),
  constraint platform_feature_flags_version_positive check (version >= 1)
);

alter table public.platform_feature_flags enable row level security;
alter table public.platform_feature_flags force row level security;

create policy platform_feature_flags_select_admin
  on public.platform_feature_flags
  for select
  to authenticated
  using (public.is_platform_admin());

create policy platform_feature_flags_deny_write
  on public.platform_feature_flags
  for all
  to authenticated
  using (false)
  with check (false);

create or replace function public.current_platform_admin_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select a.admin_role::text
  from public.platform_admins a
  where a.user_id = auth.uid()
    and a.revoked_at is null
  limit 1;
$$;

revoke all on function public.current_platform_admin_role() from public;
grant execute on function public.current_platform_admin_role() to authenticated;

create or replace function public.admin_write_audit(
  p_action text,
  p_entity_type text,
  p_entity_id uuid default null,
  p_organization_id uuid default null,
  p_metadata jsonb default '{}'::jsonb,
  p_outcome public.audit_outcome default 'success'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  insert into public.audit_logs (
    organization_id,
    actor_user_id,
    action,
    entity_type,
    entity_id,
    metadata,
    outcome
  )
  values (
    p_organization_id,
    auth.uid(),
    p_action,
    p_entity_type,
    p_entity_id,
    coalesce(p_metadata, '{}'::jsonb),
    p_outcome
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.admin_write_audit(text, text, uuid, uuid, jsonb, public.audit_outcome) from public;
grant execute on function public.admin_write_audit(text, text, uuid, uuid, jsonb, public.audit_outcome) to authenticated;

create or replace function public.admin_create_organization(
  p_name text,
  p_slug text,
  p_org_type public.org_type,
  p_invite_email text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_role text;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_role := public.current_platform_admin_role();
  if v_role is distinct from 'super_admin' and v_role is distinct from 'support' then
    raise exception 'forbidden_role' using errcode = '42501';
  end if;

  insert into public.organizations (name, slug, org_type, created_by, status)
  values (p_name, p_slug, p_org_type, auth.uid(), 'active')
  returning id into v_id;

  perform public.admin_write_audit(
    'organization.create',
    'organization',
    v_id,
    v_id,
    jsonb_build_object(
      'name', p_name,
      'slug', p_slug,
      'org_type', p_org_type::text,
      'invite_email', p_invite_email
    ),
    'success'
  );

  return v_id;
end;
$$;

revoke all on function public.admin_create_organization(text, text, public.org_type, text) from public;
grant execute on function public.admin_create_organization(text, text, public.org_type, text) to authenticated;

create or replace function public.admin_set_organization_status(
  p_organization_id uuid,
  p_status public.organization_status,
  p_confirm_name text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_role text;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_role := public.current_platform_admin_role();
  if v_role is distinct from 'super_admin' and v_role is distinct from 'support' then
    raise exception 'forbidden_role' using errcode = '42501';
  end if;

  select name into v_name from public.organizations where id = p_organization_id;
  if v_name is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if lower(trim(p_confirm_name)) is distinct from lower(trim(v_name)) then
    raise exception 'confirmation_mismatch' using errcode = '22023';
  end if;

  update public.organizations
  set status = p_status
  where id = p_organization_id;

  perform public.admin_write_audit(
    'organization.status',
    'organization',
    p_organization_id,
    p_organization_id,
    jsonb_build_object('status', p_status::text, 'confirm_name', p_confirm_name),
    'success'
  );
end;
$$;

revoke all on function public.admin_set_organization_status(uuid, public.organization_status, text) from public;
grant execute on function public.admin_set_organization_status(uuid, public.organization_status, text) to authenticated;

create or replace function public.admin_set_membership_status(
  p_membership_id uuid,
  p_status public.membership_status,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_org uuid;
  v_user uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_role := public.current_platform_admin_role();
  if v_role is distinct from 'super_admin' and v_role is distinct from 'support' then
    raise exception 'forbidden_role' using errcode = '42501';
  end if;

  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'reason_required' using errcode = '22023';
  end if;

  select organization_id, user_id into v_org, v_user
  from public.organization_memberships
  where id = p_membership_id;

  if v_org is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  -- No self-escalation / self-disable of own platform admin via membership path.
  if v_user = auth.uid() and p_status = 'revoked' then
    raise exception 'self_action_denied' using errcode = '42501';
  end if;

  update public.organization_memberships
  set status = p_status
  where id = p_membership_id;

  perform public.admin_write_audit(
    'membership.status',
    'organization_membership',
    p_membership_id,
    v_org,
    jsonb_build_object('status', p_status::text, 'reason', left(trim(p_reason), 500), 'target_user_id', v_user),
    'success'
  );
end;
$$;

revoke all on function public.admin_set_membership_status(uuid, public.membership_status, text) from public;
grant execute on function public.admin_set_membership_status(uuid, public.membership_status, text) to authenticated;

create or replace function public.admin_set_feature_flag(
  p_key text,
  p_enabled boolean,
  p_description text default null,
  p_confirm boolean default false
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_version integer;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_role := public.current_platform_admin_role();
  if v_role is distinct from 'super_admin' then
    raise exception 'forbidden_role' using errcode = '42501';
  end if;

  if not p_confirm then
    raise exception 'confirmation_required' using errcode = '22023';
  end if;

  insert into public.platform_feature_flags (key, enabled, description, version, updated_by, updated_at)
  values (p_key, p_enabled, p_description, 1, auth.uid(), timezone('utc', now()))
  on conflict (key) do update
    set enabled = excluded.enabled,
        description = coalesce(excluded.description, public.platform_feature_flags.description),
        version = public.platform_feature_flags.version + 1,
        updated_by = auth.uid(),
        updated_at = timezone('utc', now())
  returning version into v_version;

  perform public.admin_write_audit(
    'feature_flag.set',
    'platform_feature_flag',
    null,
    null,
    jsonb_build_object('key', p_key, 'enabled', p_enabled, 'version', v_version),
    'success'
  );
end;
$$;

revoke all on function public.admin_set_feature_flag(text, boolean, text, boolean) from public;
grant execute on function public.admin_set_feature_flag(text, boolean, text, boolean) to authenticated;

-- Seed non-secret platform flags (integrations stay off until approvals).
insert into public.platform_feature_flags (key, enabled, description)
values
  ('marketplace_live', false, 'Marketplace creator/media live actions'),
  ('billing_live', false, 'Live charges and pricing mutations'),
  ('finance_live', false, 'Finance dashboards backed by ledgers'),
  ('payments_provider', false, 'Approved payment provider wired'),
  ('cms_live', false, 'Public CMS publish workflow'),
  ('support_tickets_live', false, 'Support ticket backend'),
  ('automation_workflows_live', false, 'External automation workflows licensed')
on conflict (key) do nothing;
