-- Batch J: agency team invitation create / revoke (fail-closed)
-- Security-definer RPCs: token plaintext never stored; hash only.
-- Seat quota reserved on create; released on revoke of pending invite.
-- Email delivery is app-layer / SMTP — this path only persists the invite.

create or replace function public.agency_create_team_invitation(
  p_agency_organization_id uuid,
  p_email text,
  p_team_role public.agency_team_role,
  p_token_hash text,
  p_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_agency_type public.org_type;
  v_org_role text;
  v_email text;
  v_invite_id uuid;
  v_seats_used integer;
  v_seats_limit integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_agency_organization_id is null
     or p_team_role is null
     or p_expires_at is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  v_email := lower(trim(coalesce(p_email, '')));
  if v_email is null
     or char_length(v_email) < 3
     or char_length(v_email) > 320
     or position('@' in v_email) < 2 then
    raise exception 'invalid_email' using errcode = '22023';
  end if;

  if p_token_hash is null or char_length(p_token_hash) <> 64 then
    raise exception 'invalid_token_hash' using errcode = '22023';
  end if;

  if p_expires_at <= timezone('utc', now()) then
    raise exception 'invalid_expiry' using errcode = '22023';
  end if;

  v_org_role := public.current_org_role(p_agency_organization_id)::text;
  if not (
    v_org_role in ('owner', 'admin')
    or public.is_platform_admin()
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Privilege escalation: only org owners (or platform admin) may invite as team owner.
  if p_team_role = 'owner'
     and v_org_role is distinct from 'owner'
     and not public.is_platform_admin() then
    raise exception 'privilege_escalation' using errcode = '42501';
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

  if exists (
    select 1
    from public.agency_team_invitations i
    where i.agency_organization_id = p_agency_organization_id
      and lower(i.email) = v_email
      and i.status = 'pending'
      and i.revoked_at is null
      and i.accepted_at is null
      and i.expires_at > timezone('utc', now())
  ) then
    raise exception 'duplicate_invite' using errcode = '23505';
  end if;

  select q.seats_used, q.seats_limit
    into v_seats_used, v_seats_limit
  from public.agency_quota_snapshots q
  where q.agency_organization_id = p_agency_organization_id;

  if v_seats_limit is null then
    v_seats_used := 0;
    v_seats_limit := 3;
  end if;

  if v_seats_used >= v_seats_limit then
    raise exception 'seat_limit' using errcode = 'P0001';
  end if;

  insert into public.agency_team_invitations (
    agency_organization_id,
    email,
    team_role,
    status,
    token_hash,
    expires_at,
    created_by_user_id
  )
  values (
    p_agency_organization_id,
    v_email,
    p_team_role,
    'pending',
    p_token_hash,
    p_expires_at,
    v_user_id
  )
  returning id into v_invite_id;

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
    0,
    1,
    3,
    coalesce(v_seats_limit, 3),
    'starter'
  )
  on conflict (agency_organization_id) do update
    set seats_used = public.agency_quota_snapshots.seats_used + 1,
        updated_at = timezone('utc', now())
  where public.agency_quota_snapshots.seats_used < public.agency_quota_snapshots.seats_limit;

  insert into public.agency_membership_audit (
    agency_organization_id,
    actor_user_id,
    subject_email,
    action,
    to_role,
    metadata
  )
  values (
    p_agency_organization_id,
    v_user_id,
    v_email,
    'invite',
    p_team_role::text,
    jsonb_build_object('invitation_id', v_invite_id)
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
    p_agency_organization_id,
    v_user_id,
    'agency.team_invitation.create',
    'agency_team_invitation',
    v_invite_id,
    jsonb_build_object(
      'email', v_email,
      'team_role', p_team_role::text,
      'email_delivery', 'pending_smtp'
    )
  );

  return v_invite_id;
end;
$$;

revoke all on function public.agency_create_team_invitation(uuid, text, public.agency_team_role, text, timestamptz) from public;
grant execute on function public.agency_create_team_invitation(uuid, text, public.agency_team_role, text, timestamptz) to authenticated;

create or replace function public.agency_revoke_team_invitation(
  p_invitation_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_agency_id uuid;
  v_email text;
  v_status public.agency_invitation_status;
  v_role public.agency_team_role;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_invitation_id is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select i.agency_organization_id, i.email, i.status, i.team_role
    into v_agency_id, v_email, v_status, v_role
  from public.agency_team_invitations i
  where i.id = p_invitation_id;

  if v_agency_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if not (
    public.current_org_role(v_agency_id) in ('owner', 'admin')
    or public.is_platform_admin()
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if v_status is distinct from 'pending' then
    raise exception 'invitation_not_pending' using errcode = 'P0001';
  end if;

  update public.agency_team_invitations
    set
      status = 'revoked',
      revoked_at = timezone('utc', now()),
      updated_at = timezone('utc', now())
  where id = p_invitation_id
    and status = 'pending'
    and revoked_at is null
    and accepted_at is null;

  if not found then
    raise exception 'invitation_not_pending' using errcode = 'P0001';
  end if;

  update public.agency_quota_snapshots
    set
      seats_used = greatest(0, seats_used - 1),
      updated_at = timezone('utc', now())
  where agency_organization_id = v_agency_id;

  insert into public.agency_membership_audit (
    agency_organization_id,
    actor_user_id,
    subject_email,
    action,
    from_role,
    metadata
  )
  values (
    v_agency_id,
    v_user_id,
    v_email,
    'revoke_invite',
    v_role::text,
    jsonb_build_object('invitation_id', p_invitation_id)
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
    'agency.team_invitation.revoke',
    'agency_team_invitation',
    p_invitation_id,
    jsonb_build_object('email', v_email)
  );
end;
$$;

revoke all on function public.agency_revoke_team_invitation(uuid) from public;
grant execute on function public.agency_revoke_team_invitation(uuid) to authenticated;
