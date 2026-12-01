-- Growexa SCRUM-15 / WhatsApp Automation (tenant-scoped, RLS, fail-closed at app layer)

-- Connected WhatsApp Cloud API phone numbers (tokens encrypted — never select ciphertext to clients)
create table if not exists public.wa_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  waba_id text not null,
  phone_number_id text not null,
  display_phone text,
  display_name text,
  status text not null default 'disconnected',
  scopes text[] not null default '{}',
  token_ciphertext text,
  token_iv text,
  token_tag text,
  token_expires_at timestamptz,
  last_error_code text,
  connected_at timestamptz,
  disconnected_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint wa_accounts_waba_len check (char_length(waba_id) between 1 and 64),
  constraint wa_accounts_phone_id_len check (char_length(phone_number_id) between 1 and 64),
  constraint wa_accounts_display_phone_len check (display_phone is null or char_length(display_phone) <= 32),
  constraint wa_accounts_display_name_len check (display_name is null or char_length(display_name) <= 120),
  constraint wa_accounts_status_check check (
    status in ('connected', 'expired', 'revoked', 'denied', 'disconnected', 'pending')
  ),
  constraint wa_accounts_error_len check (last_error_code is null or char_length(last_error_code) <= 80)
);

create unique index if not exists wa_accounts_org_phone_uidx
  on public.wa_accounts (organization_id, phone_number_id);

create index if not exists wa_accounts_org_status_idx
  on public.wa_accounts (organization_id, status);

create trigger wa_accounts_set_updated_at
  before update on public.wa_accounts
  for each row
  execute function public.set_updated_at();

-- Short-lived Embedded Signup / OAuth state (server-only)
create table if not exists public.wa_oauth_states (
  state text primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  redirect_to text not null default '/app/settings/connected-accounts',
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint wa_oauth_state_len check (char_length(state) between 16 and 128),
  constraint wa_oauth_redirect_len check (char_length(redirect_to) between 1 and 240)
);

create index if not exists wa_oauth_states_org_idx
  on public.wa_oauth_states (organization_id, expires_at);

-- Durable webhook event deduplication + delivery receipts
create table if not exists public.wa_webhook_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete set null,
  wa_account_id uuid references public.wa_accounts (id) on delete set null,
  provider_event_id text not null,
  event_type text not null,
  request_hash text not null,
  status text not null default 'received',
  payload_summary jsonb not null default '{}'::jsonb,
  error_code text,
  created_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz,
  constraint wa_webhook_event_id_len check (char_length(provider_event_id) between 1 and 160),
  constraint wa_webhook_event_type_len check (char_length(event_type) between 1 and 80),
  constraint wa_webhook_hash_len check (char_length(request_hash) = 64),
  constraint wa_webhook_status_check check (
    status in ('received', 'processed', 'ignored', 'failed', 'duplicate')
  )
);

create unique index if not exists wa_webhook_events_provider_uidx
  on public.wa_webhook_events (provider_event_id);

create index if not exists wa_webhook_events_org_created_idx
  on public.wa_webhook_events (organization_id, created_at desc);

-- Conversations (inbox)
create table if not exists public.wa_conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  wa_account_id uuid not null references public.wa_accounts (id) on delete cascade,
  wa_user_id text not null,
  status text not null default 'open',
  handover_state text not null default 'bot',
  assigned_agent_id uuid references auth.users (id) on delete set null,
  last_user_message_at timestamptz,
  last_message_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint wa_conv_user_len check (char_length(wa_user_id) between 1 and 64),
  constraint wa_conv_status_check check (status in ('open', 'closed', 'archived')),
  constraint wa_conv_handover_check check (handover_state in ('bot', 'queued', 'human', 'resolved'))
);

create unique index if not exists wa_conversations_org_account_user_uidx
  on public.wa_conversations (organization_id, wa_account_id, wa_user_id);

create index if not exists wa_conversations_org_updated_idx
  on public.wa_conversations (organization_id, updated_at desc);

create trigger wa_conversations_set_updated_at
  before update on public.wa_conversations
  for each row
  execute function public.set_updated_at();

-- Messages
create table if not exists public.wa_messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  conversation_id uuid not null references public.wa_conversations (id) on delete cascade,
  provider_message_id text,
  direction text not null,
  message_type text not null default 'text',
  body text,
  delivery_status text not null default 'received',
  category text,
  estimated_cost_usd numeric(12, 6),
  billed_cost_usd numeric(12, 6),
  created_at timestamptz not null default timezone('utc', now()),
  constraint wa_msg_direction_check check (direction in ('inbound', 'outbound')),
  constraint wa_msg_type_len check (char_length(message_type) between 1 and 40),
  constraint wa_msg_body_len check (body is null or char_length(body) <= 4096),
  constraint wa_msg_delivery_check check (
    delivery_status in ('received', 'queued', 'sent', 'delivered', 'read', 'failed', 'denied', 'eligible')
  ),
  constraint wa_msg_provider_len check (provider_message_id is null or char_length(provider_message_id) <= 160)
);

create unique index if not exists wa_messages_provider_uidx
  on public.wa_messages (provider_message_id)
  where provider_message_id is not null;

create index if not exists wa_messages_conv_created_idx
  on public.wa_messages (conversation_id, created_at desc);

create index if not exists wa_messages_org_created_idx
  on public.wa_messages (organization_id, created_at desc);

-- Provider message templates (approval status synced — only approved sendable)
create table if not exists public.wa_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  wa_account_id uuid references public.wa_accounts (id) on delete cascade,
  name text not null,
  language text not null default 'en',
  category text not null default 'utility',
  body text not null,
  variables text[] not null default '{}',
  provider_status text not null default 'pending',
  enabled boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint wa_templates_name_len check (char_length(name) between 1 and 120),
  constraint wa_templates_lang_len check (char_length(language) between 2 and 16),
  constraint wa_templates_category_check check (
    category in ('marketing', 'utility', 'authentication', 'service')
  ),
  constraint wa_templates_body_len check (char_length(body) between 1 and 4096),
  constraint wa_templates_status_check check (
    provider_status in ('pending', 'approved', 'rejected', 'paused', 'disabled')
  )
);

create unique index if not exists wa_templates_org_name_lang_uidx
  on public.wa_templates (organization_id, name, language);

create index if not exists wa_templates_org_status_idx
  on public.wa_templates (organization_id, provider_status, enabled);

create trigger wa_templates_set_updated_at
  before update on public.wa_templates
  for each row
  execute function public.set_updated_at();

-- Consent / opt-out evidence
create table if not exists public.wa_consent (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  wa_user_id text not null,
  status text not null default 'unknown',
  source text not null default 'manual',
  evidence text,
  opted_in_at timestamptz,
  opted_out_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint wa_consent_user_len check (char_length(wa_user_id) between 1 and 64),
  constraint wa_consent_status_check check (status in ('opted_in', 'opted_out', 'unknown')),
  constraint wa_consent_source_len check (char_length(source) between 1 and 80),
  constraint wa_consent_evidence_len check (evidence is null or char_length(evidence) <= 500)
);

create unique index if not exists wa_consent_org_user_uidx
  on public.wa_consent (organization_id, wa_user_id);

create trigger wa_consent_set_updated_at
  before update on public.wa_consent
  for each row
  execute function public.set_updated_at();

-- Knowledge base documents for chatbot grounding
create table if not exists public.wa_knowledge_docs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  content text not null,
  content_hash text not null,
  mime_type text not null default 'text/plain',
  byte_size integer not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint wa_kb_title_len check (char_length(title) between 1 and 200),
  constraint wa_kb_content_len check (char_length(content) between 1 and 100000),
  constraint wa_kb_hash_len check (char_length(content_hash) = 64),
  constraint wa_kb_mime_len check (char_length(mime_type) between 1 and 80),
  constraint wa_kb_size_bounds check (byte_size between 1 and 524288)
);

create index if not exists wa_kb_org_active_idx
  on public.wa_knowledge_docs (organization_id, created_at desc)
  where deleted_at is null;

-- Dated rate card + spend caps (estimated vs billed)
create table if not exists public.wa_rate_cards (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete cascade,
  market text not null default 'IN',
  category text not null,
  usd_per_message numeric(12, 6) not null,
  effective_from date not null,
  source text not null default 'meta_public_card',
  created_at timestamptz not null default timezone('utc', now()),
  constraint wa_rate_market_len check (char_length(market) between 2 and 8),
  constraint wa_rate_category_check check (
    category in ('marketing', 'utility', 'authentication', 'service')
  ),
  constraint wa_rate_source_len check (char_length(source) between 1 and 120)
);

create index if not exists wa_rate_cards_lookup_idx
  on public.wa_rate_cards (organization_id, market, category, effective_from desc);

create table if not exists public.wa_spend_limits (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  monthly_cap_usd numeric(12, 2),
  alert_usd numeric(12, 2),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Automation / chatbot outcome events for analytics
create table if not exists public.wa_automation_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  wa_account_id uuid references public.wa_accounts (id) on delete set null,
  conversation_id uuid references public.wa_conversations (id) on delete set null,
  outcome text not null,
  message_type text not null,
  error_code text,
  idempotency_key text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint wa_auto_events_outcome_check check (
    outcome in ('eligible', 'delivered', 'failed', 'denied', 'skipped', 'deduped', 'handover')
  ),
  constraint wa_auto_events_msg_type_len check (char_length(message_type) between 1 and 40),
  constraint wa_auto_events_idem_len check (char_length(idempotency_key) between 1 and 160)
);

create unique index if not exists wa_automation_events_idem_uidx
  on public.wa_automation_events (organization_id, idempotency_key);

create index if not exists wa_automation_events_org_created_idx
  on public.wa_automation_events (organization_id, created_at desc);

-- Agent handover audit
create table if not exists public.wa_handover_audits (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  conversation_id uuid not null references public.wa_conversations (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  from_state text not null,
  to_state text not null,
  reason text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint wa_handover_from_check check (from_state in ('bot', 'queued', 'human', 'resolved')),
  constraint wa_handover_to_check check (to_state in ('bot', 'queued', 'human', 'resolved')),
  constraint wa_handover_reason_len check (reason is null or char_length(reason) <= 240)
);

create index if not exists wa_handover_audits_org_created_idx
  on public.wa_handover_audits (organization_id, created_at desc);

-- RLS
alter table public.wa_accounts enable row level security;
alter table public.wa_accounts force row level security;

create policy wa_accounts_select_member
  on public.wa_accounts for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_accounts_deny_client_insert
  on public.wa_accounts for insert to authenticated
  with check (false);

create policy wa_accounts_deny_client_update
  on public.wa_accounts for update to authenticated
  using (false);

create policy wa_accounts_deny_client_delete
  on public.wa_accounts for delete to authenticated
  using (false);

alter table public.wa_oauth_states enable row level security;
alter table public.wa_oauth_states force row level security;

create policy wa_oauth_states_deny_all_authenticated
  on public.wa_oauth_states for all to authenticated
  using (false)
  with check (false);

alter table public.wa_webhook_events enable row level security;
alter table public.wa_webhook_events force row level security;

create policy wa_webhook_events_select_member
  on public.wa_webhook_events for select to authenticated
  using (
    organization_id is not null
    and (public.is_org_member(organization_id) or public.is_platform_admin())
  );

create policy wa_webhook_events_deny_client_write
  on public.wa_webhook_events for insert to authenticated
  with check (false);

alter table public.wa_conversations enable row level security;
alter table public.wa_conversations force row level security;

create policy wa_conversations_select_member
  on public.wa_conversations for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_conversations_deny_client_write
  on public.wa_conversations for insert to authenticated
  with check (false);

create policy wa_conversations_update_member
  on public.wa_conversations for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.wa_messages enable row level security;
alter table public.wa_messages force row level security;

create policy wa_messages_select_member
  on public.wa_messages for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_messages_deny_client_write
  on public.wa_messages for insert to authenticated
  with check (false);

alter table public.wa_templates enable row level security;
alter table public.wa_templates force row level security;

create policy wa_templates_select_member
  on public.wa_templates for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_templates_insert_member
  on public.wa_templates for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy wa_templates_update_member
  on public.wa_templates for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_templates_delete_member
  on public.wa_templates for delete to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.wa_consent enable row level security;
alter table public.wa_consent force row level security;

create policy wa_consent_select_member
  on public.wa_consent for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_consent_insert_member
  on public.wa_consent for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy wa_consent_update_member
  on public.wa_consent for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.wa_knowledge_docs enable row level security;
alter table public.wa_knowledge_docs force row level security;

create policy wa_kb_select_member
  on public.wa_knowledge_docs for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_kb_insert_member
  on public.wa_knowledge_docs for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy wa_kb_update_member
  on public.wa_knowledge_docs for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.wa_rate_cards enable row level security;
alter table public.wa_rate_cards force row level security;

create policy wa_rate_cards_select_member
  on public.wa_rate_cards for select to authenticated
  using (
    organization_id is null
    or public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

create policy wa_rate_cards_deny_client_write
  on public.wa_rate_cards for insert to authenticated
  with check (false);

alter table public.wa_spend_limits enable row level security;
alter table public.wa_spend_limits force row level security;

create policy wa_spend_limits_select_member
  on public.wa_spend_limits for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_spend_limits_upsert_member
  on public.wa_spend_limits for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy wa_spend_limits_update_member
  on public.wa_spend_limits for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

alter table public.wa_automation_events enable row level security;
alter table public.wa_automation_events force row level security;

create policy wa_automation_events_select_member
  on public.wa_automation_events for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_automation_events_deny_client_write
  on public.wa_automation_events for insert to authenticated
  with check (false);

alter table public.wa_handover_audits enable row level security;
alter table public.wa_handover_audits force row level security;

create policy wa_handover_audits_select_member
  on public.wa_handover_audits for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy wa_handover_audits_deny_client_write
  on public.wa_handover_audits for insert to authenticated
  with check (false);
