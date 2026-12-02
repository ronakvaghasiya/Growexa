-- Batch M: agency client report create / publish / archive (fail-closed)
-- Adds status lifecycle (draft → published → archived) + security-definer RPCs.
-- Metrics stay null or caller-supplied sourced values only — never invented.
-- Create: agency owner/admin + active client link.
-- Status update: agency owner/admin or has_agency_client_access;
--                valid transitions only; archived is terminal.

do $$
begin
  if not exists (
    select 1 from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'agency_report_status' and n.nspname = 'public'
  ) then
    create type public.agency_report_status as enum ('draft', 'published', 'archived');
  end if;
end
$$;

alter table public.agency_client_reports
  add column if not exists status public.agency_report_status not null default 'draft';

create index if not exists agency_client_reports_status_idx
  on public.agency_client_reports (agency_organization_id, status, created_at desc);

create or replace function public.agency_create_report(
  p_agency_organization_id uuid,
  p_client_organization_id uuid,
  p_title text,
  p_source_label text,
  p_period_start date default null,
  p_period_end date default null,
  p_metrics jsonb default null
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
  v_source text;
  v_metrics jsonb;
  v_report_id uuid;
  v_key text;
  v_val numeric;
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

  v_source := trim(coalesce(p_source_label, ''));
  if char_length(v_source) < 1 or char_length(v_source) > 64 then
    raise exception 'invalid_source' using errcode = '22023';
  end if;

  if p_period_start is not null and p_period_end is not null and p_period_end < p_period_start then
    raise exception 'invalid_period' using errcode = '22023';
  end if;

  -- Metrics: null / empty object ok; otherwise object of finite non-negative numbers only.
  if p_metrics is null or p_metrics = 'null'::jsonb then
    v_metrics := null;
  elsif jsonb_typeof(p_metrics) <> 'object' then
    raise exception 'invalid_metrics' using errcode = '22023';
  elsif p_metrics = '{}'::jsonb then
    v_metrics := null;
  else
    for v_key in select key from jsonb_object_keys(p_metrics) as key
    loop
      if v_key is null or char_length(trim(v_key)) < 1 then
        raise exception 'invalid_metrics' using errcode = '22023';
      end if;
      begin
        v_val := (p_metrics ->> v_key)::numeric;
      exception
        when others then
          raise exception 'invalid_metrics' using errcode = '22023';
      end;
      if v_val is null or v_val < 0 or v_val <> v_val then
        raise exception 'invalid_metrics' using errcode = '22023';
      end if;
    end loop;
    v_metrics := p_metrics;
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

  insert into public.agency_client_reports (
    agency_organization_id,
    client_organization_id,
    title,
    period_start,
    period_end,
    source_label,
    metrics,
    status,
    created_by_user_id
  )
  values (
    p_agency_organization_id,
    p_client_organization_id,
    v_title,
    p_period_start,
    p_period_end,
    v_source,
    v_metrics,
    'draft',
    v_user_id
  )
  returning id into v_report_id;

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
    'agency.report.create',
    'agency_client_report',
    v_report_id,
    jsonb_build_object(
      'client_organization_id', p_client_organization_id,
      'title', v_title,
      'source_label', v_source,
      'status', 'draft',
      'has_metrics', v_metrics is not null
    )
  );

  return v_report_id;
end;
$$;

revoke all on function public.agency_create_report(uuid, uuid, text, text, date, date, jsonb) from public;
grant execute on function public.agency_create_report(uuid, uuid, text, text, date, date, jsonb) to authenticated;

create or replace function public.agency_update_report_status(
  p_report_id uuid,
  p_to_status public.agency_report_status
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
  v_from_status public.agency_report_status;
  v_allowed boolean := false;
  v_exported_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_report_id is null or p_to_status is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select
    r.agency_organization_id,
    r.client_organization_id,
    r.status,
    r.exported_at
  into
    v_agency_id,
    v_client_id,
    v_from_status,
    v_exported_at
  from public.agency_client_reports r
  where r.id = p_report_id;

  if v_agency_id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if not public.is_agency_client_linked(v_agency_id, v_client_id) then
    raise exception 'link_inactive' using errcode = '42501';
  end if;

  if public.is_platform_admin() then
    v_allowed := true;
  elsif public.current_org_role(v_agency_id) in ('owner', 'admin') then
    v_allowed := true;
  elsif public.has_agency_client_access(v_agency_id, v_client_id) then
    v_allowed := true;
  end if;

  if not v_allowed then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Mirror app transitions: draft→published|archived; published→archived; archived terminal.
  if not (
    (v_from_status = 'draft' and p_to_status in ('published', 'archived'))
    or (v_from_status = 'published' and p_to_status = 'archived')
  ) then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  if p_to_status = 'published' and v_exported_at is null then
    v_exported_at := timezone('utc', now());
  end if;

  update public.agency_client_reports
    set
      status = p_to_status,
      exported_at = v_exported_at,
      updated_at = timezone('utc', now())
  where id = p_report_id
    and status = v_from_status;

  if not found then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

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
    'agency.report.status_update',
    'agency_client_report',
    p_report_id,
    jsonb_build_object(
      'from_status', v_from_status::text,
      'to_status', p_to_status::text,
      'client_organization_id', v_client_id
    )
  );
end;
$$;

revoke all on function public.agency_update_report_status(uuid, public.agency_report_status) from public;
grant execute on function public.agency_update_report_status(uuid, public.agency_report_status) to authenticated;
