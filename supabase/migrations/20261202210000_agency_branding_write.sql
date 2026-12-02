-- Batch N: agency branding upsert (fail-closed)
-- Persists white-label logo path + colors + disclosure + white_label flag.
-- Optionally upserts agency_workspace_settings.display_name (brand name).
-- Owner/admin of an active agency org only; remote logo URLs rejected;
-- disclosure must mention Growexa.

create or replace function public.agency_upsert_branding(
  p_agency_organization_id uuid,
  p_logo_storage_path text default null,
  p_primary_color text default null,
  p_accent_color text default null,
  p_disclosure_text text default null,
  p_white_label_enabled boolean default false,
  p_display_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_agency_type public.org_type;
  v_logo text;
  v_primary text;
  v_accent text;
  v_disclosure text;
  v_display text;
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

  -- Logo: null/blank → null; storage-relative only (no remote URLs).
  v_logo := nullif(trim(coalesce(p_logo_storage_path, '')), '');
  if v_logo is not null then
    if char_length(v_logo) < 1 or char_length(v_logo) > 500 then
      raise exception 'invalid_logo_path' using errcode = '22023';
    end if;
    if position('://' in v_logo) > 0 or left(v_logo, 2) = '//' then
      raise exception 'remote_logo_forbidden' using errcode = '22023';
    end if;
  end if;

  v_primary := nullif(trim(coalesce(p_primary_color, '')), '');
  if v_primary is not null and v_primary !~ '^#[0-9A-Fa-f]{6}$' then
    raise exception 'invalid_primary_color' using errcode = '22023';
  end if;

  v_accent := nullif(trim(coalesce(p_accent_color, '')), '');
  if v_accent is not null and v_accent !~ '^#[0-9A-Fa-f]{6}$' then
    raise exception 'invalid_accent_color' using errcode = '22023';
  end if;

  v_disclosure := trim(coalesce(
    p_disclosure_text,
    'Prepared by Growexa for authorized client review.'
  ));
  if char_length(v_disclosure) < 1 or char_length(v_disclosure) > 1000 then
    raise exception 'invalid_disclosure' using errcode = '22023';
  end if;
  if position('growexa' in lower(v_disclosure)) = 0 then
    raise exception 'disclosure_must_mention_growexa' using errcode = '22023';
  end if;

  v_display := nullif(trim(coalesce(p_display_name, '')), '');
  if v_display is not null and (char_length(v_display) < 1 or char_length(v_display) > 160) then
    raise exception 'invalid_display_name' using errcode = '22023';
  end if;

  insert into public.agency_branding (
    agency_organization_id,
    logo_storage_path,
    primary_color,
    accent_color,
    disclosure_text,
    white_label_enabled
  )
  values (
    p_agency_organization_id,
    v_logo,
    v_primary,
    v_accent,
    v_disclosure,
    coalesce(p_white_label_enabled, false)
  )
  on conflict (agency_organization_id) do update set
    logo_storage_path = excluded.logo_storage_path,
    primary_color = excluded.primary_color,
    accent_color = excluded.accent_color,
    disclosure_text = excluded.disclosure_text,
    white_label_enabled = excluded.white_label_enabled,
    updated_at = timezone('utc', now());

  -- Brand display name lives on workspace settings (existing schema).
  insert into public.agency_workspace_settings (
    agency_organization_id,
    display_name
  )
  values (
    p_agency_organization_id,
    v_display
  )
  on conflict (agency_organization_id) do update set
    display_name = excluded.display_name,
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
    'agency.branding.upsert',
    'agency_branding',
    p_agency_organization_id,
    jsonb_build_object(
      'white_label_enabled', coalesce(p_white_label_enabled, false),
      'has_logo', v_logo is not null,
      'has_primary_color', v_primary is not null,
      'has_accent_color', v_accent is not null,
      'has_display_name', v_display is not null
    )
  );

  return p_agency_organization_id;
end;
$$;

revoke all on function public.agency_upsert_branding(uuid, text, text, text, text, boolean, text) from public;
grant execute on function public.agency_upsert_branding(uuid, text, text, text, text, boolean, text) to authenticated;
