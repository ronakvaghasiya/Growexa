-- Batch I: authorized agency↔client link create / revoke (fail-closed)
-- Security-definer RPCs: agencies cannot SELECT arbitrary orgs under RLS,
-- and client shells may be provisioned without making the actor a client member.

create or replace function public.agency_create_client_link(
  p_agency_organization_id uuid,
  p_display_name text,
  p_client_organization_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_agency_type public.org_type;
  v_client_id uuid;
  v_display text;
  v_slug text;
  v_link_id uuid;
  v_clients_used integer;
  v_clients_limit integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_agency_organization_id is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  if not (
    public.current_org_role(p_agency_organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select o.org_type into v_agency_type
  from public.organizations o
  where o.id = p_agency_organization_id
    and o.status = 'active';

  if v_agency_type is null then
    raise exception 'agency_not_found' using errcode = 'P0002';
  end if;

  if v_agency_type is distinct from 'agency' then
    raise exception 'not_agency_workspace' using errcode = '42501';
  end if;

  v_display := nullif(trim(coalesce(p_display_name, '')), '');
  if v_display is null or char_length(v_display) > 160 then
    raise exception 'invalid_display_name' using errcode = '22023';
  end if;

  -- Quota gate (default starter limits when no snapshot row yet)
  select q.clients_used, q.clients_limit
    into v_clients_used, v_clients_limit
  from public.agency_quota_snapshots q
  where q.agency_organization_id = p_agency_organization_id;

  if v_clients_limit is null then
    v_clients_used := 0;
    v_clients_limit := 3;
  end if;

  if v_clients_used >= v_clients_limit then
    raise exception 'client_limit' using errcode = 'P0001';
  end if;

  if p_client_organization_id is not null then
    if p_client_organization_id = p_agency_organization_id then
      raise exception 'same_organization' using errcode = '22023';
    end if;

    if not exists (
      select 1
      from public.organizations o
      where o.id = p_client_organization_id
        and o.status = 'active'
    ) then
      raise exception 'client_not_found' using errcode = 'P0002';
    end if;

    if exists (
      select 1
      from public.agency_client_links l
      where l.agency_organization_id = p_agency_organization_id
        and l.client_organization_id = p_client_organization_id
        and l.status = 'active'
        and l.revoked_at is null
    ) then
      raise exception 'duplicate_client' using errcode = '23505';
    end if;

    v_client_id := p_client_organization_id;
  else
    -- Provision an empty business client shell (no leads/GMV). Actor is NOT
    -- added as a member — access is only via the explicit agency link + permissions.
    v_slug := lower(regexp_replace(v_display, '[^a-zA-Z0-9]+', '-', 'g'));
    v_slug := trim(both '-' from v_slug);
    if char_length(v_slug) < 2 then
      v_slug := 'client-' || substr(replace(v_user_id::text, '-', ''), 1, 8);
    end if;
    v_slug := left(v_slug, 40) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);

    insert into public.organizations (name, slug, org_type, created_by, status)
    values (v_display, v_slug, 'business', v_user_id, 'active')
    returning id into v_client_id;
  end if;

  insert into public.agency_client_links (
    agency_organization_id,
    client_organization_id,
    status,
    display_name,
    created_by_user_id
  )
  values (
    p_agency_organization_id,
    v_client_id,
    'active',
    v_display,
    v_user_id
  )
  returning id into v_link_id;

  insert into public.agency_client_permissions (
    agency_organization_id,
    client_organization_id,
    user_id,
    team_role,
    granted_by_user_id
  )
  values (
    p_agency_organization_id,
    v_client_id,
    v_user_id,
    'owner',
    v_user_id
  );

  insert into public.agency_quota_snapshots (
    agency_organization_id,
    clients_used,
    seats_used,
    clients_limit,
    seats_limit,
    plan_code
  )
  values (
    p_agency_organization_id,
    1,
    0,
    coalesce(v_clients_limit, 3),
    3,
    'starter'
  )
  on conflict (agency_organization_id) do update
    set clients_used = public.agency_quota_snapshots.clients_used + 1,
        updated_at = timezone('utc', now())
  where public.agency_quota_snapshots.clients_used < public.agency_quota_snapshots.clients_limit;

  insert into public.audit_logs (
    organization_id,
    actor_user_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  values (
    p_agency_organization_id,
    v_user_id,
    'agency.client_link.create',
    'agency_client_link',
    v_link_id,
    jsonb_build_object(
      'client_organization_id', v_client_id,
      'display_name', v_display,
      'provisioned', p_client_organization_id is null
    )
  );

  return v_link_id;
end;
$$;

revoke all on function public.agency_create_client_link(uuid, text, uuid) from public;
grant execute on function public.agency_create_client_link(uuid, text, uuid) to authenticated;

create or replace function public.agency_revoke_client_link(
  p_link_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_agency_id uuid;
  v_client_id uuid;
  v_status public.agency_client_link_status;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_link_id is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select l.agency_organization_id, l.client_organization_id, l.status
    into v_agency_id, v_client_id, v_status
  from public.agency_client_links l
  where l.id = p_link_id;

  if v_agency_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if not (
    public.current_org_role(v_agency_id) in ('owner', 'admin')
    or public.is_platform_admin()
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if v_status is distinct from 'active' then
    raise exception 'already_revoked' using errcode = 'P0001';
  end if;

  update public.agency_client_links
    set
      status = 'revoked',
      revoked_at = timezone('utc', now()),
      revoked_by_user_id = v_user_id,
      updated_at = timezone('utc', now())
  where id = p_link_id
    and status = 'active'
    and revoked_at is null;

  if not found then
    raise exception 'already_revoked' using errcode = 'P0001';
  end if;

  update public.agency_client_permissions
    set
      revoked_at = timezone('utc', now()),
      updated_at = timezone('utc', now())
  where agency_organization_id = v_agency_id
    and client_organization_id = v_client_id
    and revoked_at is null;

  update public.agency_quota_snapshots
    set
      clients_used = greatest(0, clients_used - 1),
      updated_at = timezone('utc', now())
  where agency_organization_id = v_agency_id;

  insert into public.audit_logs (
    organization_id,
    actor_user_id,
    action,
    entity_type,
    entity_id,
    metadata
  )
  values (
    v_agency_id,
    v_user_id,
    'agency.client_link.revoke',
    'agency_client_link',
    p_link_id,
    jsonb_build_object('client_organization_id', v_client_id)
  );
end;
$$;

revoke all on function public.agency_revoke_client_link(uuid) from public;
grant execute on function public.agency_revoke_client_link(uuid) to authenticated;
