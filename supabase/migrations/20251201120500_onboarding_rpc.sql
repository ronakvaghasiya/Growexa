-- Growexa SCRUM-69 (T-045): transactional role onboarding (no admin self-registration)

create or replace function public.complete_role_onboarding(
  p_role text,
  p_organization_name text,
  p_display_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_org_type public.org_type;
  v_org_id uuid;
  v_slug text;
  v_existing uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  -- Allowed self-serve roles only — never platform admin
  if p_role not in ('creator', 'brand', 'agency', 'business') then
    raise exception 'invalid_role';
  end if;

  if public.is_platform_admin() then
    raise exception 'admin_uses_separate_flow';
  end if;

  -- Idempotent: return existing active membership org if already onboarded
  select m.organization_id into v_existing
  from public.organization_memberships m
  where m.user_id = v_user_id
    and m.status = 'active'
  order by m.created_at asc
  limit 1;

  if v_existing is not null then
    update public.profiles
      set
        display_name = coalesce(nullif(trim(p_display_name), ''), display_name),
        onboarding_completed_at = coalesce(onboarding_completed_at, timezone('utc', now())),
        updated_at = timezone('utc', now())
    where id = v_user_id;
    return v_existing;
  end if;

  if p_organization_name is null or char_length(trim(p_organization_name)) < 1 then
    raise exception 'organization_name_required';
  end if;

  v_org_type := p_role::public.org_type;
  v_slug := lower(regexp_replace(trim(p_organization_name), '[^a-zA-Z0-9]+', '-', 'g'));
  v_slug := trim(both '-' from v_slug);
  if char_length(v_slug) < 2 then
    v_slug := 'org-' || substr(replace(v_user_id::text, '-', ''), 1, 8);
  end if;
  v_slug := left(v_slug, 48) || '-' || substr(replace(v_user_id::text, '-', ''), 1, 6);

  insert into public.organizations (name, slug, org_type, created_by)
  values (trim(p_organization_name), v_slug, v_org_type, v_user_id)
  returning id into v_org_id;

  insert into public.organization_memberships (organization_id, user_id, role, status)
  values (v_org_id, v_user_id, 'owner', 'active');

  update public.profiles
    set
      display_name = coalesce(nullif(trim(p_display_name), ''), display_name),
      onboarding_completed_at = timezone('utc', now()),
      updated_at = timezone('utc', now())
  where id = v_user_id;

  insert into public.audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, metadata)
  values (
    v_org_id,
    v_user_id,
    'onboarding.completed',
    'organization',
    v_org_id,
    jsonb_build_object('role', p_role)
  );

  return v_org_id;
end;
$$;

revoke all on function public.complete_role_onboarding(text, text, text) from public;
grant execute on function public.complete_role_onboarding(text, text, text) to authenticated;
