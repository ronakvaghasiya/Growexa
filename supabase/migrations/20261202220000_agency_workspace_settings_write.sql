-- Batch 5: agency workspace settings upsert + team invite accept (fail-closed)
-- Settings: owner/admin of active agency org; timezone + display_name + notes.
-- Invite accept: redeems by token hash; email must match auth user; single-use.

create or replace function public.agency_upsert_workspace_settings(
  p_agency_organization_id uuid,
  p_display_name text default null,
  p_timezone text default 'Asia/Kolkata',
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_agency_type public.org_type;
  v_display text;
  v_timezone text;
  v_notes text;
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
  if v_display is not null and (char_length(v_display) < 1 or char_length(v_display) > 160) then
    raise exception 'invalid_display_name' using errcode = '22023';
  end if;

  v_timezone := trim(coalesce(p_timezone, 'Asia/Kolkata'));
  if char_length(v_timezone) < 1 or char_length(v_timezone) > 64 then
    raise exception 'invalid_timezone' using errcode = '22023';
  end if;
  if v_timezone !~ '^[A-Za-z_]+/[A-Za-z0-9_+-]+$' then
    raise exception 'invalid_timezone' using errcode = '22023';
  end if;

  v_notes := nullif(trim(coalesce(p_notes, '')), '');
  if v_notes is not null and (char_length(v_notes) < 1 or char_length(v_notes) > 4000) then
    raise exception 'invalid_notes' using errcode = '22023';
  end if;

  insert into public.agency_workspace_settings (
    agency_organization_id,
    display_name,
    timezone,
    default_currency,
    notes
  )
  values (
    p_agency_organization_id,
    v_display,
    v_timezone,
    'INR',
    v_notes
  )
  on conflict (agency_organization_id) do update set
    display_name = excluded.display_name,
    timezone = excluded.timezone,
    notes = excluded.notes,
    updated_at = timezone('utc', now());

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
    'agency.workspace_settings.upsert',
    'agency_workspace_settings',
    p_agency_organization_id,
    jsonb_build_object(
      'timezone', v_timezone,
      'has_display_name', v_display is not null,
      'has_notes', v_notes is not null
    )
  );

  return p_agency_organization_id;
end;
$$;

revoke all on function public.agency_upsert_workspace_settings(uuid, text, text, text) from public;
grant execute on function public.agency_upsert_workspace_settings(uuid, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Accept / redeem team invitation by token hash (single-use)
-- Does not send email — token must be shared out-of-band until SMTP is live.
-- ---------------------------------------------------------------------------

create or replace function public.agency_accept_team_invitation(
  p_token_hash text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_invite public.agency_team_invitations%rowtype;
  v_org_role public.org_member_role;
  v_membership_id uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_token_hash is null or char_length(p_token_hash) <> 64 then
    raise exception 'invalid_token' using errcode = '22023';
  end if;

  select lower(trim(coalesce(u.email, ''))) into v_email
  from auth.users u
  where u.id = v_user_id;

  if v_email is null or char_length(v_email) < 3 then
    raise exception 'email_required' using errcode = '42501';
  end if;

  select * into v_invite
  from public.agency_team_invitations i
  where i.token_hash = p_token_hash
  for update;

  if not found then
    raise exception 'invitation_not_found' using errcode = 'P0002';
  end if;

  if v_invite.status is distinct from 'pending'
     or v_invite.accepted_at is not null
     or v_invite.revoked_at is not null then
    raise exception 'invitation_not_pending' using errcode = 'P0001';
  end if;

  if v_invite.expires_at <= timezone('utc', now()) then
    update public.agency_team_invitations
      set status = 'expired',
          updated_at = timezone('utc', now())
    where id = v_invite.id;
    raise exception 'invitation_expired' using errcode = 'P0001';
  end if;

  if lower(v_invite.email) is distinct from v_email then
    raise exception 'email_mismatch' using errcode = '42501';
  end if;

  -- Map agency team role → org membership role.
  v_org_role := case v_invite.team_role
    when 'owner' then 'owner'::public.org_member_role
    when 'manager' then 'admin'::public.org_member_role
    else 'member'::public.org_member_role
  end;

  insert into public.organization_memberships (
    organization_id,
    user_id,
    role,
    status
  )
  values (
    v_invite.agency_organization_id,
    v_user_id,
    v_org_role,
    'active'
  )
  on conflict (organization_id, user_id) do update set
    role = excluded.role,
    status = 'active',
    updated_at = timezone('utc', now())
  returning id into v_membership_id;

  update public.agency_team_invitations
    set status = 'accepted',
        accepted_at = timezone('utc', now()),
        accepted_by_user_id = v_user_id,
        updated_at = timezone('utc', now())
  where id = v_invite.id;

  insert into public.agency_membership_audit (
    agency_organization_id,
    actor_user_id,
    subject_user_id,
    subject_email,
    action,
    to_role,
    metadata
  )
  values (
    v_invite.agency_organization_id,
    v_user_id,
    v_user_id,
    v_email,
    'accept',
    v_invite.team_role::text,
    jsonb_build_object('invitation_id', v_invite.id)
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
    v_invite.agency_organization_id,
    v_user_id,
    'agency.team_invitation.accept',
    'agency_team_invitation',
    v_invite.id,
    jsonb_build_object(
      'team_role', v_invite.team_role::text,
      'org_role', v_org_role::text
    )
  );

  return v_invite.agency_organization_id;
end;
$$;

revoke all on function public.agency_accept_team_invitation(text) from public;
grant execute on function public.agency_accept_team_invitation(text) to authenticated;
