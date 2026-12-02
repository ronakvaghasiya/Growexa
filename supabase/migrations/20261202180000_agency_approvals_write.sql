-- Batch K: agency approval request create / decide (fail-closed)
-- Security-definer RPCs: versioned decisions; cross-tenant denied.
-- Create: agency owner/admin + active client link.
-- Decide: agency owner/admin, designated reviewer, or client-org member;
--         staff without approve rights cannot decide.

create or replace function public.agency_create_approval_request(
  p_agency_organization_id uuid,
  p_client_organization_id uuid,
  p_title text,
  p_asset_ref text default null,
  p_reviewer_user_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_agency_type public.org_type;
  v_title text;
  v_asset text;
  v_request_id uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_agency_organization_id is null or p_client_organization_id is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  if p_agency_organization_id = p_client_organization_id then
    raise exception 'same_organization' using errcode = '22023';
  end if;

  v_title := trim(coalesce(p_title, ''));
  if char_length(v_title) < 1 or char_length(v_title) > 200 then
    raise exception 'invalid_title' using errcode = '22023';
  end if;

  v_asset := nullif(trim(coalesce(p_asset_ref, '')), '');
  if v_asset is not null and (char_length(v_asset) < 1 or char_length(v_asset) > 500) then
    raise exception 'invalid_asset_ref' using errcode = '22023';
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

  if not exists (
    select 1
    from public.organizations o
    where o.id = p_client_organization_id
      and o.status = 'active'
  ) then
    raise exception 'client_not_found' using errcode = 'P0002';
  end if;

  if not public.is_agency_client_linked(p_agency_organization_id, p_client_organization_id) then
    raise exception 'link_inactive' using errcode = '42501';
  end if;

  -- Optional reviewer must be a real auth user when provided.
  if p_reviewer_user_id is not null and not exists (
    select 1 from auth.users u where u.id = p_reviewer_user_id
  ) then
    raise exception 'invalid_reviewer' using errcode = '22023';
  end if;

  insert into public.agency_approval_requests (
    agency_organization_id,
    client_organization_id,
    title,
    asset_ref,
    version,
    status,
    requested_by_user_id,
    reviewer_user_id
  )
  values (
    p_agency_organization_id,
    p_client_organization_id,
    v_title,
    v_asset,
    1,
    'pending',
    v_user_id,
    p_reviewer_user_id
  )
  returning id into v_request_id;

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
    'agency.approval_request.create',
    'agency_approval_request',
    v_request_id,
    jsonb_build_object(
      'client_organization_id', p_client_organization_id,
      'title', v_title,
      'version', 1
    )
  );

  return v_request_id;
end;
$$;

revoke all on function public.agency_create_approval_request(uuid, uuid, text, text, uuid) from public;
grant execute on function public.agency_create_approval_request(uuid, uuid, text, text, uuid) to authenticated;

create or replace function public.agency_decide_approval(
  p_request_id uuid,
  p_decision public.agency_approval_status,
  p_note text default null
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
  v_status public.agency_approval_status;
  v_version integer;
  v_reviewer uuid;
  v_note text;
  v_agency_role text;
  v_perm_role public.agency_team_role;
  v_allowed boolean := false;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_request_id is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  if p_decision is null or p_decision not in ('approved', 'rejected', 'canceled') then
    raise exception 'invalid_decision' using errcode = '22023';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if v_note is not null and char_length(v_note) > 2000 then
    raise exception 'invalid_note' using errcode = '22023';
  end if;

  select
    r.agency_organization_id,
    r.client_organization_id,
    r.status,
    r.version,
    r.reviewer_user_id
  into
    v_agency_id,
    v_client_id,
    v_status,
    v_version,
    v_reviewer
  from public.agency_approval_requests r
  where r.id = p_request_id;

  if v_agency_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if v_status is distinct from 'pending' then
    raise exception 'not_pending' using errcode = 'P0001';
  end if;

  if not public.is_agency_client_linked(v_agency_id, v_client_id) then
    raise exception 'link_inactive' using errcode = '42501';
  end if;

  if public.is_platform_admin() then
    v_allowed := true;
  elsif v_reviewer is not null then
    -- Designated reviewer is the correct party when set.
    v_allowed := (v_reviewer = v_user_id);
  else
    v_agency_role := public.current_org_role(v_agency_id)::text;
    if v_agency_role in ('owner', 'admin') then
      v_allowed := true;
    end if;

    if not v_allowed then
      select p.team_role into v_perm_role
      from public.agency_client_permissions p
      where p.agency_organization_id = v_agency_id
        and p.client_organization_id = v_client_id
        and p.user_id = v_user_id
        and p.revoked_at is null;

      -- owner/manager have client:approve; staff does not.
      if v_perm_role in ('owner', 'manager') then
        v_allowed := true;
      end if;
    end if;

    if not v_allowed and public.is_org_member(v_client_id) then
      -- Client workspace members may decide when no designated reviewer.
      v_allowed := true;
    end if;
  end if;

  if not v_allowed then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.agency_approval_requests
    set
      status = p_decision,
      updated_at = timezone('utc', now())
  where id = p_request_id
    and status = 'pending';

  if not found then
    raise exception 'not_pending' using errcode = 'P0001';
  end if;

  insert into public.agency_approval_decisions (
    request_id,
    agency_organization_id,
    client_organization_id,
    version,
    decision,
    decided_by_user_id,
    note
  )
  values (
    p_request_id,
    v_agency_id,
    v_client_id,
    v_version,
    p_decision,
    v_user_id,
    v_note
  );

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
    'agency.approval_request.decide',
    'agency_approval_request',
    p_request_id,
    jsonb_build_object(
      'decision', p_decision::text,
      'version', v_version,
      'client_organization_id', v_client_id
    )
  );
end;
$$;

revoke all on function public.agency_decide_approval(uuid, public.agency_approval_status, text) from public;
grant execute on function public.agency_decide_approval(uuid, public.agency_approval_status, text) to authenticated;
