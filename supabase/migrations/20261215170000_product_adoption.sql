-- Growexa product adoption: progress, visits, feedback, product updates
-- RLS + tenant isolation; no support_tickets (remain Unavailable until provisioned)

create type public.adoption_surface as enum ('dashboard', 'admin');
create type public.adoption_tour_status as enum ('not_started', 'in_progress', 'completed', 'skipped');

create table if not exists public.user_adoption_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  surface public.adoption_surface not null default 'dashboard',
  welcome_seen_at timestamptz,
  wizard_step text not null default 'welcome',
  wizard_completed_at timestamptz,
  tour_status public.adoption_tour_status not null default 'not_started',
  tour_step_index int not null default 0 check (tour_step_index >= 0),
  tour_completed_at timestamptz,
  tour_skipped_at timestamptz,
  checklist_dismissed_at timestamptz,
  visit_flags jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint user_adoption_progress_wizard_step_len check (char_length(wizard_step) between 1 and 64),
  constraint user_adoption_progress_surface_org check (
    (surface = 'admin' and organization_id is null)
    or (surface = 'dashboard' and organization_id is not null)
  )
);

create unique index if not exists user_adoption_progress_dash_uidx
  on public.user_adoption_progress (user_id, organization_id)
  where surface = 'dashboard';

create unique index if not exists user_adoption_progress_admin_uidx
  on public.user_adoption_progress (user_id)
  where surface = 'admin';

create index if not exists user_adoption_progress_org_idx
  on public.user_adoption_progress (organization_id)
  where organization_id is not null;

create trigger user_adoption_progress_set_updated_at
  before update on public.user_adoption_progress
  for each row
  execute function public.set_updated_at();

alter table public.user_adoption_progress enable row level security;
alter table public.user_adoption_progress force row level security;

create policy user_adoption_progress_select_own
  on public.user_adoption_progress
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_platform_admin()
  );

create policy user_adoption_progress_insert_own
  on public.user_adoption_progress
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (
      (surface = 'admin' and organization_id is null and public.is_platform_admin())
      or (
        surface = 'dashboard'
        and organization_id is not null
        and public.is_org_member(organization_id)
      )
    )
  );

create policy user_adoption_progress_update_own
  on public.user_adoption_progress
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (
      (surface = 'admin' and organization_id is null)
      or (
        surface = 'dashboard'
        and organization_id is not null
        and public.is_org_member(organization_id)
      )
    )
  );

create policy user_adoption_progress_deny_delete
  on public.user_adoption_progress
  for delete
  to authenticated
  using (false);

-- Product updates / What’s New (public read for authenticated; write via service role / admin RPC)
create table if not exists public.product_updates (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  summary text not null,
  body text not null,
  audience text not null default 'all',
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint product_updates_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint product_updates_title_len check (char_length(title) between 1 and 160),
  constraint product_updates_summary_len check (char_length(summary) between 1 and 400)
);

create unique index if not exists product_updates_slug_uidx on public.product_updates (slug);
create index if not exists product_updates_published_idx
  on public.product_updates (published_at desc nulls last);

create trigger product_updates_set_updated_at
  before update on public.product_updates
  for each row
  execute function public.set_updated_at();

alter table public.product_updates enable row level security;
alter table public.product_updates force row level security;

create policy product_updates_select_published
  on public.product_updates
  for select
  to authenticated
  using (
    (
      published_at is not null
      and published_at <= timezone('utc', now())
    )
    or public.is_platform_admin()
  );

create policy product_updates_deny_write
  on public.product_updates
  for insert
  to authenticated
  with check (false);

create policy product_updates_deny_update
  on public.product_updates
  for update
  to authenticated
  using (false);

create policy product_updates_deny_delete
  on public.product_updates
  for delete
  to authenticated
  using (false);

-- Seed a few published updates (honest, no fabricated metrics)
insert into public.product_updates (slug, title, summary, body, audience, published_at)
values
  (
    'getting-started-checklist',
    'Getting Started checklist',
    'Checklist items complete from real workspace actions only.',
    'Your Getting Started list marks items done when Growexa finds real evidence in your tenant — leads, client links, follow-ups, or visit flags. Empty workspaces stay empty.',
    'all',
    timezone('utc', now())
  ),
  (
    'spotlight-quick-tour',
    'Role-aware quick tour',
    'Optional spotlight tour with Next, Back, Skip, Resume, and Restart.',
    'Tours highlight permitted navigation for agency, business, brand, creator, media partner (authorized media routes), and Super Admin. Progress persists per user.',
    'all',
    timezone('utc', now())
  ),
  (
    'provider-gates-honest',
    'Honest integration gates',
    'Meta, Razorpay, and marketplace stay fail-closed until approved.',
    'Provider checklists show Live / Pending / Not live. Help and automation templates label gated items instead of pretending channels are live.',
    'all',
    timezone('utc', now())
  )
on conflict (slug) do nothing;

-- Customer feedback (consent-aware; not auto-published)
create table if not exists public.customer_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete set null,
  surface public.adoption_surface not null default 'dashboard',
  category text not null default 'general',
  message text not null,
  rating smallint check (rating is null or (rating between 1 and 5)),
  consent_contact boolean not null default false,
  consent_case_study boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  constraint customer_feedback_message_len check (char_length(message) between 1 and 4000),
  constraint customer_feedback_category_len check (char_length(category) between 1 and 64)
);

create index if not exists customer_feedback_user_idx on public.customer_feedback (user_id);
create index if not exists customer_feedback_org_idx on public.customer_feedback (organization_id);
create index if not exists customer_feedback_created_idx on public.customer_feedback (created_at desc);

alter table public.customer_feedback enable row level security;
alter table public.customer_feedback force row level security;

create policy customer_feedback_select_own_or_admin
  on public.customer_feedback
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_platform_admin());

create policy customer_feedback_insert_own
  on public.customer_feedback
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (
      organization_id is null
      or public.is_org_member(organization_id)
      or public.is_platform_admin()
    )
  );

create policy customer_feedback_deny_update
  on public.customer_feedback
  for update
  to authenticated
  using (false);

create policy customer_feedback_deny_delete
  on public.customer_feedback
  for delete
  to authenticated
  using (false);

-- Upsert progress RPC (idempotent, membership-checked)
create or replace function public.upsert_adoption_progress(
  p_surface public.adoption_surface,
  p_organization_id uuid default null,
  p_welcome_seen boolean default null,
  p_wizard_step text default null,
  p_wizard_completed boolean default null,
  p_tour_status public.adoption_tour_status default null,
  p_tour_step_index int default null,
  p_checklist_dismissed boolean default null,
  p_visit_flags jsonb default null
)
returns public.user_adoption_progress
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_row public.user_adoption_progress;
  v_now timestamptz := timezone('utc', now());
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  if p_surface = 'dashboard' then
    if p_organization_id is null then
      raise exception 'organization_required';
    end if;
    if not public.is_org_member(p_organization_id) then
      raise exception 'forbidden';
    end if;
  elsif p_surface = 'admin' then
    if not public.is_platform_admin() then
      raise exception 'forbidden';
    end if;
    p_organization_id := null;
  end if;

  if p_surface = 'admin' then
    select * into v_row
    from public.user_adoption_progress
    where user_id = v_user_id and surface = 'admin'
    limit 1;
  else
    select * into v_row
    from public.user_adoption_progress
    where user_id = v_user_id
      and organization_id = p_organization_id
      and surface = 'dashboard'
    limit 1;
  end if;

  if v_row.id is null then
    insert into public.user_adoption_progress (
      user_id,
      organization_id,
      surface,
      welcome_seen_at,
      wizard_step,
      wizard_completed_at,
      tour_status,
      tour_step_index,
      tour_completed_at,
      tour_skipped_at,
      checklist_dismissed_at,
      visit_flags
    )
    values (
      v_user_id,
      p_organization_id,
      p_surface,
      case when coalesce(p_welcome_seen, false) then v_now else null end,
      coalesce(nullif(trim(p_wizard_step), ''), 'welcome'),
      case when coalesce(p_wizard_completed, false) then v_now else null end,
      coalesce(p_tour_status, 'not_started'),
      greatest(coalesce(p_tour_step_index, 0), 0),
      case when p_tour_status = 'completed' then v_now else null end,
      case when p_tour_status = 'skipped' then v_now else null end,
      case when coalesce(p_checklist_dismissed, false) then v_now else null end,
      coalesce(p_visit_flags, '{}'::jsonb)
    )
    returning * into v_row;
    return v_row;
  end if;

  update public.user_adoption_progress
  set
    welcome_seen_at = case
      when coalesce(p_welcome_seen, false) then coalesce(welcome_seen_at, v_now)
      else welcome_seen_at
    end,
    wizard_step = coalesce(nullif(trim(p_wizard_step), ''), wizard_step),
    wizard_completed_at = case
      when coalesce(p_wizard_completed, false) then coalesce(wizard_completed_at, v_now)
      else wizard_completed_at
    end,
    tour_status = coalesce(p_tour_status, tour_status),
    tour_step_index = coalesce(p_tour_step_index, tour_step_index),
    tour_completed_at = case
      when p_tour_status = 'completed' then coalesce(tour_completed_at, v_now)
      when p_tour_status = 'not_started' then null
      when p_tour_status = 'in_progress' and coalesce(p_tour_step_index, -1) = 0 then null
      else tour_completed_at
    end,
    tour_skipped_at = case
      when p_tour_status = 'skipped' then coalesce(tour_skipped_at, v_now)
      when p_tour_status in ('not_started', 'in_progress', 'completed') then null
      else tour_skipped_at
    end,
    checklist_dismissed_at = case
      when coalesce(p_checklist_dismissed, false) then coalesce(checklist_dismissed_at, v_now)
      else checklist_dismissed_at
    end,
    visit_flags = case
      when p_visit_flags is null then visit_flags
      else visit_flags || p_visit_flags
    end,
    updated_at = v_now
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.upsert_adoption_progress(
  public.adoption_surface, uuid, boolean, text, boolean, public.adoption_tour_status, int, boolean, jsonb
) from public;
grant execute on function public.upsert_adoption_progress(
  public.adoption_surface, uuid, boolean, text, boolean, public.adoption_tour_status, int, boolean, jsonb
) to authenticated;
