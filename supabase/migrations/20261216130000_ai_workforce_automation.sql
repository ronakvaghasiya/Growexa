-- Batch L1/L2: AI workforce agents + local workflow execution + inbox polish
-- No commercial live flag flips. Simulated inbox remains labeled simulated.

-- ---------------------------------------------------------------------------
-- AI agent catalog + tenant configs
-- ---------------------------------------------------------------------------

create type public.ai_agent_key as enum ('sales', 'support', 'onboarding');
create type public.ai_agent_run_status as enum (
  'running', 'completed', 'failed', 'budget_exhausted', 'paused', 'awaiting_approval'
);
create type public.ai_tool_approval_status as enum (
  'pending', 'approved', 'rejected', 'expired'
);

create table if not exists public.ai_agent_definitions (
  key public.ai_agent_key primary key,
  name text not null,
  description text not null default '',
  default_model text not null default 'gpt-4o-mini',
  default_instructions text not null default '',
  default_knowledge text not null default '',
  default_monthly_token_budget integer not null default 250000,
  default_tools jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ai_agent_def_name_len check (char_length(name) between 1 and 120),
  constraint ai_agent_def_budget_pos check (default_monthly_token_budget >= 0)
);

insert into public.ai_agent_definitions (
  key, name, description, default_monthly_token_budget
) values
  ('sales', 'Sales Agent', 'Lead qualification and CRM assist', 500000),
  ('support', 'Support Agent', 'Inbox drafts and FAQ assist', 400000),
  ('onboarding', 'Onboarding Agent', 'Workspace setup guidance', 250000)
on conflict (key) do nothing;

create table if not exists public.ai_agent_org_configs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  agent_key public.ai_agent_key not null,
  active boolean not null default false,
  paused boolean not null default false,
  model text not null default 'gpt-4o-mini',
  instructions text not null default '',
  knowledge text not null default '',
  enabled_tools jsonb not null default '[]'::jsonb,
  monthly_token_budget integer not null default 250000,
  tokens_used_month integer not null default 0,
  estimated_cost_micros bigint not null default 0,
  budget_month date not null default date_trunc('month', timezone('utc', now()))::date,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint ai_agent_org_unique unique (organization_id, agent_key),
  constraint ai_agent_org_budget_nonneg check (monthly_token_budget >= 0),
  constraint ai_agent_org_tokens_nonneg check (tokens_used_month >= 0),
  constraint ai_agent_org_cost_nonneg check (estimated_cost_micros >= 0),
  constraint ai_agent_org_model_len check (char_length(model) between 1 and 80),
  constraint ai_agent_org_instructions_len check (char_length(instructions) <= 16000),
  constraint ai_agent_org_knowledge_len check (char_length(knowledge) <= 24000)
);

create trigger ai_agent_org_configs_set_updated_at
  before update on public.ai_agent_org_configs
  for each row
  execute function public.set_updated_at();

create index if not exists ai_agent_org_configs_org_idx
  on public.ai_agent_org_configs (organization_id, active);

create table if not exists public.ai_agent_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  agent_key public.ai_agent_key not null,
  status public.ai_agent_run_status not null default 'running',
  actor_user_id uuid references auth.users (id) on delete set null,
  input_summary text,
  output_summary text,
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  credit_cost integer not null default 0,
  error_code text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  constraint ai_agent_runs_tokens_nonneg check (input_tokens >= 0 and output_tokens >= 0),
  constraint ai_agent_runs_credit_nonneg check (credit_cost >= 0),
  constraint ai_agent_runs_summary_len check (
    (input_summary is null or char_length(input_summary) <= 500)
    and (output_summary is null or char_length(output_summary) <= 1000)
  )
);

create index if not exists ai_agent_runs_org_idx
  on public.ai_agent_runs (organization_id, created_at desc);

create table if not exists public.ai_agent_messages (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.ai_agent_runs (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  role text not null,
  content text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  constraint ai_agent_messages_role_check check (role in ('system', 'user', 'assistant', 'tool')),
  constraint ai_agent_messages_content_len check (char_length(content) <= 16000)
);

create index if not exists ai_agent_messages_run_idx
  on public.ai_agent_messages (run_id, created_at);

create table if not exists public.ai_agent_tool_calls (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.ai_agent_runs (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  tool_name text not null,
  arguments jsonb not null default '{}'::jsonb,
  result jsonb,
  sensitive boolean not null default false,
  approval_id uuid,
  status text not null default 'executed',
  created_at timestamptz not null default timezone('utc', now()),
  constraint ai_agent_tool_name_len check (char_length(tool_name) between 1 and 80),
  constraint ai_agent_tool_status_check check (
    status in ('executed', 'pending_approval', 'rejected', 'failed', 'skipped')
  )
);

create index if not exists ai_agent_tool_calls_run_idx
  on public.ai_agent_tool_calls (run_id, created_at);

create table if not exists public.ai_agent_tool_approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  run_id uuid not null references public.ai_agent_runs (id) on delete cascade,
  tool_call_id uuid references public.ai_agent_tool_calls (id) on delete set null,
  tool_name text not null,
  arguments jsonb not null default '{}'::jsonb,
  status public.ai_tool_approval_status not null default 'pending',
  requested_by uuid references auth.users (id) on delete set null,
  reviewed_by uuid references auth.users (id) on delete set null,
  review_note text,
  created_at timestamptz not null default timezone('utc', now()),
  reviewed_at timestamptz,
  constraint ai_agent_approval_tool_len check (char_length(tool_name) between 1 and 80),
  constraint ai_agent_approval_note_len check (review_note is null or char_length(review_note) <= 500)
);

create index if not exists ai_agent_tool_approvals_org_idx
  on public.ai_agent_tool_approvals (organization_id, status, created_at desc);

create table if not exists public.ai_agent_audit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete cascade,
  agent_key public.ai_agent_key,
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ai_agent_audit_action_len check (char_length(action) between 1 and 80)
);

create index if not exists ai_agent_audit_org_idx
  on public.ai_agent_audit_events (organization_id, created_at desc);

-- Platform-wide agent control (super admin defaults / pause)
create table if not exists public.ai_agent_platform_controls (
  agent_key public.ai_agent_key primary key,
  globally_enabled boolean not null default true,
  forced_model text,
  max_monthly_token_budget integer,
  notes text not null default '',
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint ai_agent_platform_budget_check check (
    max_monthly_token_budget is null or max_monthly_token_budget >= 0
  )
);

insert into public.ai_agent_platform_controls (agent_key, globally_enabled)
values ('sales', true), ('support', true), ('onboarding', true)
on conflict (agent_key) do nothing;

-- ---------------------------------------------------------------------------
-- Workflow local execution + templates
-- ---------------------------------------------------------------------------

alter type public.workflow_run_mode add value if not exists 'local';
alter type public.workflow_status add value if not exists 'paused';

alter table public.workflow_runs drop constraint if exists workflow_runs_mode_simulation;

alter table public.workflow_runs
  add column if not exists idempotency_key text,
  add column if not exists attempt integer not null default 1,
  add column if not exists error_message text,
  add column if not exists started_at timestamptz,
  add column if not exists finished_at timestamptz;

create unique index if not exists workflow_runs_idem_uidx
  on public.workflow_runs (organization_id, idempotency_key)
  where idempotency_key is not null;

create table if not exists public.workflow_templates (
  id text primary key,
  name text not null,
  industry text not null,
  description text not null default '',
  channel public.workflow_channel not null default 'any',
  graph jsonb not null,
  requires_integrations text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  constraint workflow_templates_name_len check (char_length(name) between 1 and 160),
  constraint workflow_templates_industry_len check (char_length(industry) between 1 and 80)
);

-- Executable template graphs (local/sim only — Meta send still blocked in engine)
insert into public.workflow_templates (id, name, industry, description, channel, graph, requires_integrations)
values
(
  'tpl-real-estate-lead',
  'Real estate inquiry → qualify → CRM tag',
  'real_estate',
  'WhatsApp inquiry keyword branch, delay, tag lead, simulated reply',
  'whatsapp',
  '{"nodes":[{"id":"t1","type":"trigger_wa_inbound","label":"WA inquiry","x":40,"y":120,"config":{}},{"id":"c1","type":"condition_keyword","label":"Keyword site/visit","x":240,"y":120,"config":{"keyword":"visit"}},{"id":"d1","type":"delay","label":"Wait 2m","x":440,"y":120,"config":{"delayMs":120000}},{"id":"a1","type":"action_tag_lead","label":"Tag hot","x":640,"y":80,"config":{"tag":"re-hot"}},{"id":"r1","type":"action_reply_template","label":"Reply","x":640,"y":180,"config":{"body":"Thanks for your interest. A consultant will follow up (simulated)."}},{"id":"e1","type":"end","label":"End","x":840,"y":120}],"edges":[{"id":"e1","from":"t1","to":"c1"},{"id":"e2","from":"c1","to":"d1"},{"id":"e3","from":"d1","to":"a1"},{"id":"e4","from":"a1","to":"r1"},{"id":"e5","from":"r1","to":"e1"}]}'::jsonb,
  array['whatsapp']
),
(
  'tpl-wedding-booking',
  'Wedding inquiry → branch → handover',
  'wedding',
  'IG comment trigger, package keyword, handover to human',
  'instagram',
  '{"nodes":[{"id":"t1","type":"trigger_ig_comment","label":"IG comment","x":40,"y":120,"config":{}},{"id":"c1","type":"condition_branch","label":"Contains package","x":260,"y":120,"config":{"mode":"contains","value":"package"}},{"id":"r1","type":"action_reply_template","label":"Package info","x":500,"y":60,"config":{"body":"Here are our wedding packages (simulated)."}},{"id":"h1","type":"action_set_handover","label":"Handover","x":500,"y":180,"config":{"state":"agent"}},{"id":"e1","type":"end","label":"End","x":720,"y":120}],"edges":[{"id":"e1","from":"t1","to":"c1"},{"id":"e2","from":"c1","to":"r1"},{"id":"e3","from":"c1","to":"h1"},{"id":"e4","from":"r1","to":"e1"},{"id":"e5","from":"h1","to":"e1"}]}'::jsonb,
  array['instagram']
),
(
  'tpl-ecommerce-abandoned',
  'Ecommerce cart nudge (simulated)',
  'ecommerce',
  'Webhook-style inbound → delay → reply template',
  'any',
  '{"nodes":[{"id":"t1","type":"trigger_wa_inbound","label":"Cart event","x":40,"y":100,"config":{}},{"id":"d1","type":"delay","label":"1h delay","x":260,"y":100,"config":{"delayMs":3600000}},{"id":"r1","type":"action_reply_template","label":"Nudge","x":480,"y":100,"config":{"body":"Still interested? Your cart is waiting (simulated)."}},{"id":"e1","type":"end","label":"End","x":700,"y":100}],"edges":[{"id":"e1","from":"t1","to":"d1"},{"id":"e2","from":"d1","to":"r1"},{"id":"e3","from":"r1","to":"e1"}]}'::jsonb,
  array[]::text[]
),
(
  'tpl-b2b-demo',
  'B2B demo request → CRM tag',
  'b2b',
  'WA inbound demo keyword → tag → reply',
  'whatsapp',
  '{"nodes":[{"id":"t1","type":"trigger_wa_inbound","label":"Demo request","x":40,"y":100,"config":{}},{"id":"c1","type":"condition_keyword","label":"demo","x":240,"y":100,"config":{"keyword":"demo"}},{"id":"a1","type":"action_tag_lead","label":"Tag demo","x":440,"y":100,"config":{"tag":"b2b-demo"}},{"id":"r1","type":"action_reply_template","label":"Confirm","x":640,"y":100,"config":{"body":"Thanks — we will schedule a demo (simulated)."}},{"id":"e1","type":"end","label":"End","x":840,"y":100}],"edges":[{"id":"e1","from":"t1","to":"c1"},{"id":"e2","from":"c1","to":"a1"},{"id":"e3","from":"a1","to":"r1"},{"id":"e4","from":"r1","to":"e1"}]}'::jsonb,
  array['whatsapp']
),
(
  'tpl-agency-client-update',
  'Agency weekly update reminder',
  'agencies',
  'Manual-style trigger → tag → simulated reply',
  'any',
  '{"nodes":[{"id":"t1","type":"trigger_wa_inbound","label":"Status ping","x":40,"y":100,"config":{}},{"id":"a1","type":"action_tag_lead","label":"Tag update","x":280,"y":100,"config":{"tag":"agency-update"}},{"id":"r1","type":"action_reply_template","label":"Ack","x":520,"y":100,"config":{"body":"Update noted — your AM will follow up (simulated)."}},{"id":"e1","type":"end","label":"End","x":760,"y":100}],"edges":[{"id":"e1","from":"t1","to":"a1"},{"id":"e2","from":"a1","to":"r1"},{"id":"e3","from":"r1","to":"e1"}]}'::jsonb,
  array[]::text[]
),
(
  'tpl-creator-collab',
  'Creator collab inquiry',
  'creators',
  'IG DM → keyword collab → reply',
  'instagram',
  '{"nodes":[{"id":"t1","type":"trigger_ig_dm","label":"IG DM","x":40,"y":100,"config":{}},{"id":"c1","type":"condition_keyword","label":"collab","x":260,"y":100,"config":{"keyword":"collab"}},{"id":"r1","type":"action_reply_template","label":"Media kit","x":500,"y":100,"config":{"body":"Thanks! Share your brief — here is our collab process (simulated)."}},{"id":"e1","type":"end","label":"End","x":740,"y":100}],"edges":[{"id":"e1","from":"t1","to":"c1"},{"id":"e2","from":"c1","to":"r1"},{"id":"e3","from":"r1","to":"e1"}]}'::jsonb,
  array['instagram']
),
(
  'tpl-regional-media',
  'Regional media booking inquiry',
  'regional_media',
  'WA inbound → branch → handover',
  'whatsapp',
  '{"nodes":[{"id":"t1","type":"trigger_wa_inbound","label":"Booking","x":40,"y":100,"config":{}},{"id":"c1","type":"condition_branch","label":"rate card","x":260,"y":100,"config":{"mode":"contains","value":"rate"}},{"id":"r1","type":"action_reply_template","label":"Rates","x":500,"y":40,"config":{"body":"Rate card request received (simulated)."}},{"id":"h1","type":"action_set_handover","label":"Sales handover","x":500,"y":160,"config":{"state":"agent"}},{"id":"e1","type":"end","label":"End","x":720,"y":100}],"edges":[{"id":"e1","from":"t1","to":"c1"},{"id":"e2","from":"c1","to":"r1"},{"id":"e3","from":"c1","to":"h1"},{"id":"e4","from":"r1","to":"e1"},{"id":"e5","from":"h1","to":"e1"}]}'::jsonb,
  array['whatsapp']
),
(
  'tpl-coaching-funnel',
  'Coaching discovery call',
  'coaching',
  'WA inbound → delay → reply',
  'whatsapp',
  '{"nodes":[{"id":"t1","type":"trigger_wa_inbound","label":"Discovery","x":40,"y":100,"config":{}},{"id":"d1","type":"delay","label":"15m","x":260,"y":100,"config":{"delayMs":900000}},{"id":"r1","type":"action_reply_template","label":"Book link","x":500,"y":100,"config":{"body":"Book a discovery call — link shared in sim only."}},{"id":"e1","type":"end","label":"End","x":740,"y":100}],"edges":[{"id":"e1","from":"t1","to":"d1"},{"id":"e2","from":"d1","to":"r1"},{"id":"e3","from":"r1","to":"e1"}]}'::jsonb,
  array['whatsapp']
),
(
  'tpl-clinic-appointment',
  'Clinic appointment request',
  'clinics',
  'WA inbound appointment → tag → reply',
  'whatsapp',
  '{"nodes":[{"id":"t1","type":"trigger_wa_inbound","label":"Appt","x":40,"y":100,"config":{}},{"id":"c1","type":"condition_keyword","label":"appointment","x":240,"y":100,"config":{"keyword":"appointment"}},{"id":"a1","type":"action_tag_lead","label":"Tag appt","x":460,"y":100,"config":{"tag":"clinic-appt"}},{"id":"r1","type":"action_reply_template","label":"Confirm","x":680,"y":100,"config":{"body":"Appointment request received (simulated)."}},{"id":"e1","type":"end","label":"End","x":900,"y":100}],"edges":[{"id":"e1","from":"t1","to":"c1"},{"id":"e2","from":"c1","to":"a1"},{"id":"e3","from":"a1","to":"r1"},{"id":"e4","from":"r1","to":"e1"}]}'::jsonb,
  array['whatsapp']
),
(
  'tpl-restaurant-reservation',
  'Restaurant reservation',
  'restaurants',
  'IG DM reservation → reply',
  'instagram',
  '{"nodes":[{"id":"t1","type":"trigger_ig_dm","label":"DM","x":40,"y":100,"config":{}},{"id":"c1","type":"condition_keyword","label":"reserve","x":260,"y":100,"config":{"keyword":"reserve"}},{"id":"r1","type":"action_reply_template","label":"Hold","x":500,"y":100,"config":{"body":"Reservation request noted (simulated)."}},{"id":"e1","type":"end","label":"End","x":740,"y":100}],"edges":[{"id":"e1","from":"t1","to":"c1"},{"id":"e2","from":"c1","to":"r1"},{"id":"e3","from":"r1","to":"e1"}]}'::jsonb,
  array['instagram']
),
(
  'tpl-local-services',
  'Local services quote request',
  'local_services',
  'WA quote → tag → handover',
  'whatsapp',
  '{"nodes":[{"id":"t1","type":"trigger_wa_inbound","label":"Quote","x":40,"y":100,"config":{}},{"id":"c1","type":"condition_keyword","label":"quote","x":240,"y":100,"config":{"keyword":"quote"}},{"id":"a1","type":"action_tag_lead","label":"Tag quote","x":440,"y":100,"config":{"tag":"local-quote"}},{"id":"h1","type":"action_set_handover","label":"Human","x":640,"y":100,"config":{"state":"agent"}},{"id":"e1","type":"end","label":"End","x":840,"y":100}],"edges":[{"id":"e1","from":"t1","to":"c1"},{"id":"e2","from":"c1","to":"a1"},{"id":"e3","from":"a1","to":"h1"},{"id":"e4","from":"h1","to":"e1"}]}'::jsonb,
  array['whatsapp']
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Unified inbox polish (still sim_* — never live customer claims)
-- ---------------------------------------------------------------------------

alter table public.sim_conversations
  add column if not exists assigned_to uuid references auth.users (id) on delete set null,
  add column if not exists tags text[] not null default '{}',
  add column if not exists notes text not null default '',
  add column if not exists unread_count integer not null default 0,
  add column if not exists website_source boolean not null default false;

alter table public.sim_conversations
  drop constraint if exists sim_conversations_channel_widen;

-- Allow website channel via text status already; keep enum as-is for IG/WA.
-- Website threads use channel whatsapp/instagram with website_source=true or new enum value:
alter type public.sim_inbox_channel add value if not exists 'website';

create table if not exists public.sim_conversation_notes (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.sim_conversations (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  author_user_id uuid references auth.users (id) on delete set null,
  body text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint sim_notes_body_len check (char_length(body) between 1 and 4000)
);

create index if not exists sim_conversation_notes_conv_idx
  on public.sim_conversation_notes (conversation_id, created_at desc);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.ai_agent_definitions enable row level security;
alter table public.ai_agent_definitions force row level security;
alter table public.ai_agent_org_configs enable row level security;
alter table public.ai_agent_org_configs force row level security;
alter table public.ai_agent_runs enable row level security;
alter table public.ai_agent_runs force row level security;
alter table public.ai_agent_messages enable row level security;
alter table public.ai_agent_messages force row level security;
alter table public.ai_agent_tool_calls enable row level security;
alter table public.ai_agent_tool_calls force row level security;
alter table public.ai_agent_tool_approvals enable row level security;
alter table public.ai_agent_tool_approvals force row level security;
alter table public.ai_agent_audit_events enable row level security;
alter table public.ai_agent_audit_events force row level security;
alter table public.ai_agent_platform_controls enable row level security;
alter table public.ai_agent_platform_controls force row level security;
alter table public.workflow_templates enable row level security;
alter table public.workflow_templates force row level security;
alter table public.sim_conversation_notes enable row level security;
alter table public.sim_conversation_notes force row level security;

create policy ai_agent_definitions_read
  on public.ai_agent_definitions for select to authenticated
  using (true);

create policy ai_agent_org_configs_member
  on public.ai_agent_org_configs for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy ai_agent_runs_member
  on public.ai_agent_runs for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ai_agent_messages_member
  on public.ai_agent_messages for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ai_agent_tool_calls_member
  on public.ai_agent_tool_calls for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ai_agent_tool_approvals_member
  on public.ai_agent_tool_approvals for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy ai_agent_audit_member
  on public.ai_agent_audit_events for select to authenticated
  using (
    organization_id is null
    or public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

create policy ai_agent_audit_insert_member
  on public.ai_agent_audit_events for insert to authenticated
  with check (
    organization_id is null
    or public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

create policy ai_agent_platform_admin_read
  on public.ai_agent_platform_controls for select to authenticated
  using (public.is_platform_admin() or true);

create policy ai_agent_platform_admin_write
  on public.ai_agent_platform_controls for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy workflow_templates_read
  on public.workflow_templates for select to authenticated
  using (true);

create policy sim_conversation_notes_member
  on public.sim_conversation_notes for all to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());
