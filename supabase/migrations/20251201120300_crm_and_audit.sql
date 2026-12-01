-- Growexa SCRUM-60 ERD entities: leads, campaigns, creators, audit (tenant-keyed)

create type public.lead_status as enum (
  'new',
  'contacted',
  'qualified',
  'won',
  'lost',
  'archived'
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  owner_user_id uuid references auth.users (id) on delete set null,
  email text,
  full_name text,
  phone text,
  source text,
  status public.lead_status not null default 'new',
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint leads_email_len check (email is null or char_length(email) <= 320),
  constraint leads_full_name_len check (full_name is null or char_length(full_name) <= 160)
);

create index if not exists leads_org_status_idx on public.leads (organization_id, status);
create index if not exists leads_org_created_idx on public.leads (organization_id, created_at desc);
create index if not exists leads_owner_idx on public.leads (owner_user_id);

create trigger leads_set_updated_at
  before update on public.leads
  for each row
  execute function public.set_updated_at();

-- Campaign scaffolding (marketplace/campaign scale is future; schema ready for CRM)
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  status text not null default 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint campaigns_name_len check (char_length(name) between 1 and 160),
  constraint campaigns_status_len check (char_length(status) between 1 and 40)
);

create index if not exists campaigns_org_idx on public.campaigns (organization_id, status);

create trigger campaigns_set_updated_at
  before update on public.campaigns
  for each row
  execute function public.set_updated_at();

-- Creator profiles scoped to an organization (agency client roster / future marketplace)
create table if not exists public.creators (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  display_name text not null,
  handle text,
  platform text,
  profile_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint creators_display_name_len check (char_length(display_name) between 1 and 160)
);

create index if not exists creators_org_idx on public.creators (organization_id);
create index if not exists creators_handle_idx on public.creators (organization_id, handle);

create trigger creators_set_updated_at
  before update on public.creators
  for each row
  execute function public.set_updated_at();

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete set null,
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint audit_logs_action_len check (char_length(action) between 1 and 80),
  constraint audit_logs_entity_type_len check (char_length(entity_type) between 1 and 80)
);

create index if not exists audit_logs_org_created_idx
  on public.audit_logs (organization_id, created_at desc);
create index if not exists audit_logs_actor_idx on public.audit_logs (actor_user_id);
