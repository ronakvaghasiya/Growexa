-- Batch K: marketplace category reference seed + native workflow builder + sim inbox
-- + admin import policy for regional media. No commercial live flag flips.
-- Fixture / simulated rows must be labeled in app layer — never as live customers.

-- ---------------------------------------------------------------------------
-- Marketplace categories (reference data — not customer inventory)
-- ---------------------------------------------------------------------------

insert into public.marketplace_categories (slug, name, active)
values
  ('tech', 'Technology', true),
  ('lifestyle', 'Lifestyle', true),
  ('food', 'Food & Beverage', true),
  ('fashion', 'Fashion', true),
  ('education', 'Education', true),
  ('finance', 'Finance', true),
  ('entertainment', 'Entertainment', true),
  ('regional', 'Regional / Local', true)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Admin may insert regional media pages during authorized import
-- ---------------------------------------------------------------------------

drop policy if exists regional_media_pages_insert_owner on public.regional_media_pages;
create policy regional_media_pages_insert_owner
  on public.regional_media_pages
  for insert
  to authenticated
  with check (
    (public.is_org_member(organization_id) and owner_user_id = auth.uid())
    or public.is_platform_admin()
  );

-- ---------------------------------------------------------------------------
-- Native Growexa workflow definitions (NOT n8n OEM)
-- ---------------------------------------------------------------------------

create type public.workflow_channel as enum ('instagram', 'whatsapp', 'any');
create type public.workflow_status as enum ('draft', 'active', 'archived');
create type public.workflow_run_mode as enum ('simulation');
create type public.workflow_run_outcome as enum ('completed', 'blocked', 'error');

create table if not exists public.workflow_definitions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  channel public.workflow_channel not null default 'any',
  status public.workflow_status not null default 'draft',
  current_version integer not null default 1,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint workflow_definitions_name_len check (char_length(name) between 1 and 160),
  constraint workflow_definitions_version_pos check (current_version >= 1)
);

create index if not exists workflow_definitions_org_idx
  on public.workflow_definitions (organization_id, status);

create trigger workflow_definitions_set_updated_at
  before update on public.workflow_definitions
  for each row
  execute function public.set_updated_at();

create table if not exists public.workflow_versions (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references public.workflow_definitions (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  version integer not null,
  graph jsonb not null default '{"nodes":[],"edges":[]}'::jsonb,
  validation jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint workflow_versions_version_pos check (version >= 1),
  constraint workflow_versions_unique unique (workflow_id, version)
);

create index if not exists workflow_versions_workflow_idx
  on public.workflow_versions (workflow_id, version desc);

create table if not exists public.workflow_runs (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references public.workflow_definitions (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  version integer not null,
  mode public.workflow_run_mode not null default 'simulation',
  trigger_event jsonb not null default '{}'::jsonb,
  trace jsonb not null default '[]'::jsonb,
  outcome public.workflow_run_outcome not null default 'completed',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint workflow_runs_mode_simulation check (mode = 'simulation')
);

create index if not exists workflow_runs_org_idx
  on public.workflow_runs (organization_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Simulated unified inbox (never pollutes wa_messages / ig live analytics)
-- ---------------------------------------------------------------------------

create type public.sim_inbox_channel as enum ('instagram', 'whatsapp');
create type public.sim_message_direction as enum ('inbound', 'outbound');

create table if not exists public.sim_conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  channel public.sim_inbox_channel not null,
  external_user text not null,
  status text not null default 'open',
  handover_state text not null default 'bot',
  last_message_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  constraint sim_conversations_external_len check (char_length(external_user) between 1 and 120),
  constraint sim_conversations_status_len check (char_length(status) between 1 and 40)
);

create index if not exists sim_conversations_org_idx
  on public.sim_conversations (organization_id, last_message_at desc);

create table if not exists public.sim_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.sim_conversations (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  direction public.sim_message_direction not null,
  body text not null,
  simulated boolean not null default true,
  workflow_run_id uuid references public.workflow_runs (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint sim_messages_body_len check (char_length(body) between 1 and 4000),
  constraint sim_messages_simulated_true check (simulated = true)
);

create index if not exists sim_messages_conversation_idx
  on public.sim_messages (conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.workflow_definitions enable row level security;
alter table public.workflow_definitions force row level security;
alter table public.workflow_versions enable row level security;
alter table public.workflow_versions force row level security;
alter table public.workflow_runs enable row level security;
alter table public.workflow_runs force row level security;
alter table public.sim_conversations enable row level security;
alter table public.sim_conversations force row level security;
alter table public.sim_messages enable row level security;
alter table public.sim_messages force row level security;

create policy workflow_definitions_member
  on public.workflow_definitions for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy workflow_versions_member
  on public.workflow_versions for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy workflow_runs_member
  on public.workflow_runs for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy sim_conversations_member
  on public.sim_conversations for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy sim_messages_member
  on public.sim_messages for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());
