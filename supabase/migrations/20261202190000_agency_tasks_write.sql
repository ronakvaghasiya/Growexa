-- Batch L: agency task create / status update (fail-closed)
-- Security-definer RPCs: activity log + audit; cross-tenant denied.
-- Create: agency owner/admin + active client link.
-- Update status: agency owner/admin or has_agency_client_access;
--                valid transitions only; cancel/complete via status.

create or replace function public.agency_create_task(
  p_agency_organization_id uuid,
  p_client_organization_id uuid,
  p_title text,
  p_description text default null,
  p_due_at timestamptz default null,
  p_assignee_user_id uuid default null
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
  v_description text;
  v_task_id uuid;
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

  v_description := nullif(trim(coalesce(p_description, '')), '');
  if v_description is not null and (char_length(v_description) < 1 or char_length(v_description) > 4000) then
    raise exception 'invalid_description' using errcode = '22023';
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

  -- Optional assignee must exist and hold active client-scoped permission.
  if p_assignee_user_id is not null then
    if not exists (
      select 1 from auth.users u where u.id = p_assignee_user_id
    ) then
      raise exception 'invalid_assignee' using errcode = '22023';
    end if;

    if not exists (
      select 1
      from public.agency_client_permissions p
      where p.agency_organization_id = p_agency_organization_id
        and p.client_organization_id = p_client_organization_id
        and p.user_id = p_assignee_user_id
        and p.revoked_at is null
    ) then
      raise exception 'forbidden_assignee' using errcode = '42501';
    end if;
  end if;

  insert into public.agency_tasks (
    agency_organization_id,
    client_organization_id,
    title,
    description,
    status,
    assignee_user_id,
    due_at,
    created_by_user_id
  )
  values (
    p_agency_organization_id,
    p_client_organization_id,
    v_title,
    v_description,
    'todo',
    p_assignee_user_id,
    p_due_at,
    v_user_id
  )
  returning id into v_task_id;

  insert into public.agency_task_activity (
    task_id,
    agency_organization_id,
    actor_user_id,
    action,
    from_status,
    to_status,
    note
  )
  values (
    v_task_id,
    p_agency_organization_id,
    v_user_id,
    'created',
    null,
    'todo',
    null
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
    'agency.task.create',
    'agency_task',
    v_task_id,
    jsonb_build_object(
      'client_organization_id', p_client_organization_id,
      'title', v_title,
      'status', 'todo'
    )
  );

  return v_task_id;
end;
$$;

revoke all on function public.agency_create_task(uuid, uuid, text, text, timestamptz, uuid) from public;
grant execute on function public.agency_create_task(uuid, uuid, text, text, timestamptz, uuid) to authenticated;

create or replace function public.agency_update_task_status(
  p_task_id uuid,
  p_to_status public.agency_task_status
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
  v_from_status public.agency_task_status;
  v_allowed boolean := false;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_task_id is null or p_to_status is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select
    t.agency_organization_id,
    t.client_organization_id,
    t.status
  into
    v_agency_id,
    v_client_id,
    v_from_status
  from public.agency_tasks t
  where t.id = p_task_id;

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

  -- Mirror app TRANSITIONS matrix (fail closed on illegal moves).
  if not (
    (v_from_status = 'todo' and p_to_status in ('in_progress', 'blocked', 'canceled'))
    or (v_from_status = 'in_progress' and p_to_status in ('blocked', 'done', 'todo', 'canceled'))
    or (v_from_status = 'blocked' and p_to_status in ('todo', 'in_progress', 'canceled'))
    or (v_from_status = 'done' and p_to_status = 'todo')
    -- canceled is terminal
  ) then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  update public.agency_tasks
    set
      status = p_to_status,
      updated_at = timezone('utc', now())
  where id = p_task_id
    and status = v_from_status;

  if not found then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  insert into public.agency_task_activity (
    task_id,
    agency_organization_id,
    actor_user_id,
    action,
    from_status,
    to_status,
    note
  )
  values (
    p_task_id,
    v_agency_id,
    v_user_id,
    'status_change',
    v_from_status::text,
    p_to_status::text,
    null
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
    'agency.task.status_update',
    'agency_task',
    p_task_id,
    jsonb_build_object(
      'from_status', v_from_status::text,
      'to_status', p_to_status::text,
      'client_organization_id', v_client_id
    )
  );
end;
$$;

revoke all on function public.agency_update_task_status(uuid, public.agency_task_status) from public;
grant execute on function public.agency_update_task_status(uuid, public.agency_task_status) to authenticated;
