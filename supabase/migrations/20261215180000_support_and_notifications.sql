-- Batch A: support tickets + in-app notifications (SCRUM-129 / SCRUM-102)
-- Tenant RLS; customer vs internal message visibility; admin audit on privileged mutations.

create type public.support_ticket_status as enum ('open', 'pending', 'resolved', 'closed');
create type public.support_ticket_priority as enum ('low', 'normal', 'high');
create type public.support_message_visibility as enum ('customer', 'internal');

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  subject text not null,
  status public.support_ticket_status not null default 'open',
  priority public.support_ticket_priority not null default 'normal',
  assigned_to uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint support_tickets_subject_len check (char_length(subject) between 1 and 200)
);

create index if not exists support_tickets_org_idx
  on public.support_tickets (organization_id, created_at desc);
create index if not exists support_tickets_status_idx
  on public.support_tickets (status, updated_at desc);
create index if not exists support_tickets_assigned_idx
  on public.support_tickets (assigned_to)
  where assigned_to is not null;

create trigger support_tickets_set_updated_at
  before update on public.support_tickets
  for each row
  execute function public.set_updated_at();

alter table public.support_tickets enable row level security;
alter table public.support_tickets force row level security;

create policy support_tickets_select
  on public.support_tickets
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

create policy support_tickets_deny_direct_write
  on public.support_tickets
  for insert
  to authenticated
  with check (false);

create policy support_tickets_deny_update
  on public.support_tickets
  for update
  to authenticated
  using (false);

create policy support_tickets_deny_delete
  on public.support_tickets
  for delete
  to authenticated
  using (false);

create table if not exists public.support_ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  author_user_id uuid not null references auth.users (id) on delete cascade,
  visibility public.support_message_visibility not null default 'customer',
  body text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint support_ticket_messages_body_len check (char_length(body) between 1 and 8000)
);

create index if not exists support_ticket_messages_ticket_idx
  on public.support_ticket_messages (ticket_id, created_at asc);

alter table public.support_ticket_messages enable row level security;
alter table public.support_ticket_messages force row level security;

-- Customers see customer-visible messages on their org tickets; admins see all.
create policy support_ticket_messages_select
  on public.support_ticket_messages
  for select
  to authenticated
  using (
    public.is_platform_admin()
    or (
      public.is_org_member(organization_id)
      and visibility = 'customer'
    )
  );

create policy support_ticket_messages_deny_direct_write
  on public.support_ticket_messages
  for insert
  to authenticated
  with check (false);

create policy support_ticket_messages_deny_update
  on public.support_ticket_messages
  for update
  to authenticated
  using (false);

create policy support_ticket_messages_deny_delete
  on public.support_ticket_messages
  for delete
  to authenticated
  using (false);

-- In-app notifications (tenant + user scoped)
create table if not exists public.app_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  body text not null,
  href text,
  kind text not null default 'system',
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint app_notifications_title_len check (char_length(title) between 1 and 160),
  constraint app_notifications_body_len check (char_length(body) between 1 and 1000),
  constraint app_notifications_kind_len check (char_length(kind) between 1 and 64),
  constraint app_notifications_href_len check (href is null or char_length(href) between 1 and 400)
);

create index if not exists app_notifications_user_org_idx
  on public.app_notifications (user_id, organization_id, created_at desc);
create index if not exists app_notifications_unread_idx
  on public.app_notifications (user_id, organization_id)
  where read_at is null;

alter table public.app_notifications enable row level security;
alter table public.app_notifications force row level security;

create policy app_notifications_select_own
  on public.app_notifications
  for select
  to authenticated
  using (
    user_id = auth.uid()
    and public.is_org_member(organization_id)
  );

create policy app_notifications_deny_insert
  on public.app_notifications
  for insert
  to authenticated
  with check (false);

create policy app_notifications_update_own
  on public.app_notifications
  for update
  to authenticated
  using (user_id = auth.uid() and public.is_org_member(organization_id))
  with check (user_id = auth.uid() and public.is_org_member(organization_id));

create policy app_notifications_deny_delete
  on public.app_notifications
  for delete
  to authenticated
  using (false);

-- Helpers
create or replace function public.notify_app_user(
  p_user_id uuid,
  p_organization_id uuid,
  p_title text,
  p_body text,
  p_href text default null,
  p_kind text default 'system'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_user_id is null or p_organization_id is null then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  insert into public.app_notifications (
    user_id, organization_id, title, body, href, kind
  ) values (
    p_user_id,
    p_organization_id,
    left(trim(p_title), 160),
    left(trim(p_body), 1000),
    nullif(trim(coalesce(p_href, '')), ''),
    left(trim(coalesce(p_kind, 'system')), 64)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.notify_app_user(uuid, uuid, text, text, text, text) from public;
grant execute on function public.notify_app_user(uuid, uuid, text, text, text, text) to authenticated;

create or replace function public.create_support_ticket(
  p_organization_id uuid,
  p_subject text,
  p_body text,
  p_priority public.support_ticket_priority default 'normal'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_ticket_id uuid;
  v_subject text;
  v_body text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_organization_id is null or not public.is_org_member(p_organization_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_subject := nullif(trim(coalesce(p_subject, '')), '');
  v_body := nullif(trim(coalesce(p_body, '')), '');
  if v_subject is null or char_length(v_subject) > 200 then
    raise exception 'invalid_subject' using errcode = '22023';
  end if;
  if v_body is null or char_length(v_body) > 8000 then
    raise exception 'invalid_body' using errcode = '22023';
  end if;

  insert into public.support_tickets (
    organization_id, created_by, subject, priority
  ) values (
    p_organization_id, v_user_id, v_subject, coalesce(p_priority, 'normal')
  )
  returning id into v_ticket_id;

  insert into public.support_ticket_messages (
    ticket_id, organization_id, author_user_id, visibility, body
  ) values (
    v_ticket_id, p_organization_id, v_user_id, 'customer', v_body
  );

  return v_ticket_id;
end;
$$;

revoke all on function public.create_support_ticket(uuid, text, text, public.support_ticket_priority) from public;
grant execute on function public.create_support_ticket(uuid, text, text, public.support_ticket_priority) to authenticated;

create or replace function public.add_support_ticket_message(
  p_ticket_id uuid,
  p_body text,
  p_visibility public.support_message_visibility default 'customer'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_org uuid;
  v_created_by uuid;
  v_body text;
  v_msg_id uuid;
  v_is_admin boolean;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  v_body := nullif(trim(coalesce(p_body, '')), '');
  if v_body is null or char_length(v_body) > 8000 then
    raise exception 'invalid_body' using errcode = '22023';
  end if;

  select t.organization_id, t.created_by
    into v_org, v_created_by
  from public.support_tickets t
  where t.id = p_ticket_id;

  if v_org is null then
    raise exception 'ticket_not_found' using errcode = 'P0002';
  end if;

  v_is_admin := public.is_platform_admin();

  if not v_is_admin and not public.is_org_member(v_org) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- Customers may only post customer-visible replies; cannot set internal.
  if not v_is_admin then
    if p_visibility is distinct from 'customer' then
      raise exception 'forbidden_visibility' using errcode = '42501';
    end if;
  end if;

  insert into public.support_ticket_messages (
    ticket_id, organization_id, author_user_id, visibility, body
  ) values (
    p_ticket_id, v_org, v_user_id, coalesce(p_visibility, 'customer'), v_body
  )
  returning id into v_msg_id;

  update public.support_tickets
    set updated_at = timezone('utc', now()),
        status = case
          when v_is_admin and status = 'open' then 'pending'::public.support_ticket_status
          when not v_is_admin and status in ('pending', 'resolved') then 'open'::public.support_ticket_status
          else status
        end
  where id = p_ticket_id;

  -- Notify ticket creator on customer-visible admin reply (not self).
  if v_is_admin and coalesce(p_visibility, 'customer') = 'customer' and v_created_by is distinct from v_user_id then
    perform public.notify_app_user(
      v_created_by,
      v_org,
      'Support reply',
      left(v_body, 200),
      '/app/help?tab=support',
      'support_reply'
    );
    perform public.admin_write_audit(
      'support.message',
      'support_ticket',
      p_ticket_id,
      v_org,
      jsonb_build_object('visibility', p_visibility, 'message_id', v_msg_id),
      'success'
    );
  elsif v_is_admin and coalesce(p_visibility, 'customer') = 'internal' then
    perform public.admin_write_audit(
      'support.internal_note',
      'support_ticket',
      p_ticket_id,
      v_org,
      jsonb_build_object('message_id', v_msg_id),
      'success'
    );
  end if;

  return v_msg_id;
end;
$$;

revoke all on function public.add_support_ticket_message(uuid, text, public.support_message_visibility) from public;
grant execute on function public.add_support_ticket_message(uuid, text, public.support_message_visibility) to authenticated;

create or replace function public.admin_set_support_ticket_status(
  p_ticket_id uuid,
  p_status public.support_ticket_status
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select organization_id into v_org from public.support_tickets where id = p_ticket_id;
  if v_org is null then
    raise exception 'ticket_not_found' using errcode = 'P0002';
  end if;

  update public.support_tickets
    set status = p_status
  where id = p_ticket_id;

  perform public.admin_write_audit(
    'support.status',
    'support_ticket',
    p_ticket_id,
    v_org,
    jsonb_build_object('status', p_status),
    'success'
  );
end;
$$;

revoke all on function public.admin_set_support_ticket_status(uuid, public.support_ticket_status) from public;
grant execute on function public.admin_set_support_ticket_status(uuid, public.support_ticket_status) to authenticated;

create or replace function public.admin_assign_support_ticket(
  p_ticket_id uuid,
  p_assignee uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select organization_id into v_org from public.support_tickets where id = p_ticket_id;
  if v_org is null then
    raise exception 'ticket_not_found' using errcode = 'P0002';
  end if;

  if p_assignee is not null and not exists (
    select 1 from public.platform_admins a
    where a.user_id = p_assignee and a.revoked_at is null
  ) then
    raise exception 'assignee_not_admin' using errcode = '22023';
  end if;

  update public.support_tickets
    set assigned_to = p_assignee
  where id = p_ticket_id;

  perform public.admin_write_audit(
    'support.assign',
    'support_ticket',
    p_ticket_id,
    v_org,
    jsonb_build_object('assigned_to', p_assignee),
    'success'
  );
end;
$$;

revoke all on function public.admin_assign_support_ticket(uuid, uuid) from public;
grant execute on function public.admin_assign_support_ticket(uuid, uuid) to authenticated;

create or replace function public.mark_app_notifications_read(
  p_organization_id uuid,
  p_ids uuid[] default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_organization_id is null or not public.is_org_member(p_organization_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_ids is null or cardinality(p_ids) = 0 then
    update public.app_notifications n
      set read_at = timezone('utc', now())
    where n.user_id = v_user_id
      and n.organization_id = p_organization_id
      and n.read_at is null;
  else
    update public.app_notifications n
      set read_at = timezone('utc', now())
    where n.user_id = v_user_id
      and n.organization_id = p_organization_id
      and n.read_at is null
      and n.id = any (p_ids);
  end if;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.mark_app_notifications_read(uuid, uuid[]) from public;
grant execute on function public.mark_app_notifications_read(uuid, uuid[]) to authenticated;

-- Flip platform flag now that schema exists (still no inventing of tickets).
insert into public.platform_feature_flags (key, enabled, description)
values ('support_tickets_live', true, 'Support ticket backend')
on conflict (key) do update
  set enabled = true,
      description = excluded.description,
      version = public.platform_feature_flags.version + 1,
      updated_at = timezone('utc', now());
