-- Growexa SCRUM-14 / Instagram Automation (tenant-scoped, RLS, fail-closed at app layer)

-- Connected Instagram professional accounts (tokens encrypted at rest — never select ciphertext to clients)
create table if not exists public.ig_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  ig_user_id text not null,
  username text,
  account_type text,
  status text not null default 'disconnected',
  scopes text[] not null default '{}',
  token_ciphertext text,
  token_iv text,
  token_tag text,
  token_expires_at timestamptz,
  refresh_lock_until timestamptz,
  last_error_code text,
  connected_at timestamptz,
  disconnected_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint ig_accounts_ig_user_len check (char_length(ig_user_id) between 1 and 64),
  constraint ig_accounts_username_len check (username is null or char_length(username) <= 120),
  constraint ig_accounts_type_len check (account_type is null or char_length(account_type) <= 40),
  constraint ig_accounts_status_check check (
    status in ('connected', 'expired', 'revoked', 'denied', 'disconnected', 'pending')
  ),
  constraint ig_accounts_error_len check (last_error_code is null or char_length(last_error_code) <= 80)
);

create unique index if not exists ig_accounts_org_ig_user_uidx
  on public.ig_accounts (organization_id, ig_user_id);

create index if not exists ig_accounts_org_status_idx
  on public.ig_accounts (organization_id, status);

create trigger ig_accounts_set_updated_at
  before update on public.ig_accounts
  for each row
  execute function public.set_updated_at();

-- Short-lived OAuth state (server-only)
create table if not exists public.ig_oauth_states (
  state text primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  redirect_to text not null default '/app/settings/connected-accounts',
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ig_oauth_state_len check (char_length(state) between 16 and 128),
  constraint ig_oauth_redirect_len check (char_length(redirect_to) between 1 and 240)
);

create index if not exists ig_oauth_states_org_idx
  on public.ig_oauth_states (organization_id, expires_at);

-- Durable webhook event deduplication
create table if not exists public.ig_webhook_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete set null,
  ig_account_id uuid references public.ig_accounts (id) on delete set null,
  provider_event_id text not null,
  event_type text not null,
  request_hash text not null,
  status text not null default 'received',
  payload_summary jsonb not null default '{}'::jsonb,
  error_code text,
  created_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz,
  constraint ig_webhook_event_id_len check (char_length(provider_event_id) between 1 and 160),
  constraint ig_webhook_event_type_len check (char_length(event_type) between 1 and 80),
  constraint ig_webhook_hash_len check (char_length(request_hash) = 64),
  constraint ig_webhook_status_check check (
    status in ('received', 'processed', 'ignored', 'failed', 'duplicate')
  )
);

create unique index if not exists ig_webhook_events_provider_uidx
  on public.ig_webhook_events (provider_event_id);

create index if not exists ig_webhook_events_org_created_idx
  on public.ig_webhook_events (organization_id, created_at desc);

-- Workspace reply templates
create table if not exists public.ig_reply_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  body text not null,
  variables text[] not null default '{}',
  enabled boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint ig_templates_name_len check (char_length(name) between 1 and 120),
  constraint ig_templates_body_len check (char_length(body) between 1 and 1000)
);

create index if not exists ig_reply_templates_org_idx
  on public.ig_reply_templates (organization_id, enabled);

create trigger ig_reply_templates_set_updated_at
  before update on public.ig_reply_templates
  for each row
  execute function public.set_updated_at();

-- Native automation rules (no customer-embedded n8n)
create table if not exists public.ig_automation_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  ig_account_id uuid references public.ig_accounts (id) on delete cascade,
  name text not null,
  trigger_type text not null,
  keywords text[] not null default '{}',
  conditions jsonb not null default '{}'::jsonb,
  template_id uuid references public.ig_reply_templates (id) on delete set null,
  reply_body text,
  priority integer not null default 100,
  enabled boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint ig_rules_name_len check (char_length(name) between 1 and 120),
  constraint ig_rules_trigger_check check (
    trigger_type in ('comment_to_dm', 'keyword_dm', 'story_reply')
  ),
  constraint ig_rules_priority_bounds check (priority between 0 and 10000),
  constraint ig_rules_reply_len check (reply_body is null or char_length(reply_body) <= 1000)
);

create index if not exists ig_automation_rules_org_enabled_idx
  on public.ig_automation_rules (organization_id, enabled, priority);

create trigger ig_automation_rules_set_updated_at
  before update on public.ig_automation_rules
  for each row
  execute function public.set_updated_at();

-- Automation outcome events for analytics (no invented reach metrics)
create table if not exists public.ig_automation_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  ig_account_id uuid references public.ig_accounts (id) on delete set null,
  rule_id uuid references public.ig_automation_rules (id) on delete set null,
  webhook_event_id uuid references public.ig_webhook_events (id) on delete set null,
  outcome text not null,
  message_type text not null,
  error_code text,
  idempotency_key text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ig_auto_events_outcome_check check (
    outcome in ('eligible', 'delivered', 'failed', 'denied', 'skipped', 'deduped')
  ),
  constraint ig_auto_events_msg_type_len check (char_length(message_type) between 1 and 40),
  constraint ig_auto_events_idem_len check (char_length(idempotency_key) between 1 and 160)
);

create unique index if not exists ig_automation_events_idem_uidx
  on public.ig_automation_events (organization_id, idempotency_key);

create index if not exists ig_automation_events_org_created_idx
  on public.ig_automation_events (organization_id, created_at desc);

create index if not exists ig_automation_events_rule_idx
  on public.ig_automation_events (organization_id, rule_id, outcome);

-- Meta-required data deletion / deauthorize tracking
create table if not exists public.ig_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete set null,
  ig_user_id text,
  confirmation_code text not null,
  status text not null default 'received',
  request_hash text not null,
  retention_exception text,
  created_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  constraint ig_deletion_code_len check (char_length(confirmation_code) between 8 and 64),
  constraint ig_deletion_status_check check (
    status in ('received', 'in_progress', 'completed', 'rejected')
  ),
  constraint ig_deletion_hash_len check (char_length(request_hash) = 64)
);

create unique index if not exists ig_deletion_requests_code_uidx
  on public.ig_deletion_requests (confirmation_code);

-- RLS
alter table public.ig_accounts enable row level security;
alter table public.ig_accounts force row level security;

create policy ig_accounts_select_member
  on public.ig_accounts for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

-- Members must not write token ciphertext from the client — service role / server only
create policy ig_accounts_deny_client_insert
  on public.ig_accounts for insert to authenticated
  with check (false);

create policy ig_accounts_deny_client_update
  on public.ig_accounts for update to authenticated
  using (false);

create policy ig_accounts_deny_client_delete
  on public.ig_accounts for delete to authenticated
  using (false);

alter table public.ig_oauth_states enable row level security;
alter table public.ig_oauth_states force row level security;

create policy ig_oauth_states_deny_all_authenticated
  on public.ig_oauth_states for all to authenticated
  using (false)
  with check (false);

alter table public.ig_webhook_events enable row level security;
alter table public.ig_webhook_events force row level security;

create policy ig_webhook_events_select_member
  on public.ig_webhook_events for select to authenticated
  using (
    organization_id is not null
    and (public.is_org_member(organization_id) or public.is_platform_admin())
  );

create policy ig_webhook_events_deny_client_write
  on public.ig_webhook_events for insert to authenticated
  with check (false);

alter table public.ig_reply_templates enable row level security;
alter table public.ig_reply_templates force row level security;

create policy ig_reply_templates_select_member
  on public.ig_reply_templates for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ig_reply_templates_insert_member
  on public.ig_reply_templates for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy ig_reply_templates_update_member
  on public.ig_reply_templates for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ig_reply_templates_delete_member
  on public.ig_reply_templates for delete to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.ig_automation_rules enable row level security;
alter table public.ig_automation_rules force row level security;

create policy ig_automation_rules_select_member
  on public.ig_automation_rules for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ig_automation_rules_insert_member
  on public.ig_automation_rules for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy ig_automation_rules_update_member
  on public.ig_automation_rules for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ig_automation_rules_delete_member
  on public.ig_automation_rules for delete to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.ig_automation_events enable row level security;
alter table public.ig_automation_events force row level security;

create policy ig_automation_events_select_member
  on public.ig_automation_events for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ig_automation_events_deny_client_write
  on public.ig_automation_events for insert to authenticated
  with check (false);

alter table public.ig_deletion_requests enable row level security;
alter table public.ig_deletion_requests force row level security;

create policy ig_deletion_requests_select_admin
  on public.ig_deletion_requests for select to authenticated
  using (
    public.is_platform_admin()
    or (organization_id is not null and public.is_org_member(organization_id))
  );

create policy ig_deletion_requests_deny_client_write
  on public.ig_deletion_requests for insert to authenticated
  with check (false);
