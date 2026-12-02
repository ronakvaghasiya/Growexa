-- Growexa SCRUM-16 / T-166: subscription billing schema
-- Minor-unit amounts, currency, unique provider IDs, RLS, valid status transitions.
-- Live charges remain gated by platform_feature_flags + app env (no secrets here).

create type public.billing_interval as enum ('month', 'year');
create type public.subscription_status as enum (
  'trialing',
  'incomplete',
  'active',
  'past_due',
  'canceling',
  'canceled',
  'expired'
);
create type public.payment_event_status as enum ('received', 'processed', 'ignored', 'failed');
create type public.invoice_status as enum ('draft', 'open', 'paid', 'void', 'refunded');
create type public.refund_status as enum (
  'requested',
  'approved',
  'denied',
  'processing',
  'succeeded',
  'failed'
);
create type public.billing_provider as enum ('razorpay', 'none');

-- Versioned plan catalog (server-authoritative; seed is draft / unapproved)
create table if not exists public.billing_plan_versions (
  id text primary key,
  code text not null,
  name text not null,
  version integer not null,
  interval public.billing_interval not null,
  amount_minor integer not null,
  currency text not null default 'INR',
  prices_approved boolean not null default false,
  entitlements jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  constraint billing_plan_amount_pos check (amount_minor > 0),
  constraint billing_plan_currency_inr check (currency = 'INR'),
  constraint billing_plan_version_pos check (version >= 1),
  constraint billing_plan_code_len check (char_length(code) between 1 and 40)
);

create unique index if not exists billing_plan_versions_code_interval_version_uidx
  on public.billing_plan_versions (code, interval, version);

-- Tenant subscriptions
create table if not exists public.billing_subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  plan_version_id text not null references public.billing_plan_versions (id),
  status public.subscription_status not null default 'incomplete',
  provider public.billing_provider not null default 'none',
  provider_subscription_id text,
  provider_customer_id text,
  current_period_start timestamptz not null,
  current_period_end timestamptz not null,
  cancel_at_period_end boolean not null default false,
  pending_plan_version_id text references public.billing_plan_versions (id),
  pending_effective_at timestamptz,
  idempotency_key text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint billing_sub_period_valid check (current_period_end > current_period_start),
  constraint billing_sub_idem_len check (char_length(idempotency_key) between 8 and 160),
  constraint billing_sub_provider_sub_len check (
    provider_subscription_id is null or char_length(provider_subscription_id) between 1 and 120
  )
);

create unique index if not exists billing_subscriptions_org_idem_uidx
  on public.billing_subscriptions (organization_id, idempotency_key);

create unique index if not exists billing_subscriptions_provider_sub_uidx
  on public.billing_subscriptions (provider, provider_subscription_id)
  where provider_subscription_id is not null;

create index if not exists billing_subscriptions_org_status_idx
  on public.billing_subscriptions (organization_id, status);

create trigger billing_subscriptions_set_updated_at
  before update on public.billing_subscriptions
  for each row
  execute function public.set_updated_at();

-- Entitlement grants (activated only after verified payment events)
create table if not exists public.billing_entitlements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subscription_id uuid not null references public.billing_subscriptions (id) on delete cascade,
  plan_version_id text not null references public.billing_plan_versions (id),
  features jsonb not null default '[]'::jsonb,
  seats integer not null default 0,
  leads_per_month integer not null default 0,
  ai_credits_per_month integer not null default 0,
  active boolean not null default false,
  valid_from timestamptz not null,
  valid_until timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint billing_ent_seats_nonneg check (seats >= 0),
  constraint billing_ent_leads_nonneg check (leads_per_month >= 0),
  constraint billing_ent_credits_nonneg check (ai_credits_per_month >= 0),
  constraint billing_ent_window check (valid_until > valid_from)
);

create index if not exists billing_entitlements_org_active_idx
  on public.billing_entitlements (organization_id, active, valid_until desc);

-- Payment / webhook events (persist before process; unique provider event id)
create table if not exists public.billing_payment_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete set null,
  provider public.billing_provider not null default 'razorpay',
  provider_event_id text not null,
  event_type text not null,
  status public.payment_event_status not null default 'received',
  payload_hash text not null,
  payload jsonb not null default '{}'::jsonb,
  error_code text,
  processed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint billing_pe_event_len check (char_length(event_type) between 1 and 120),
  constraint billing_pe_provider_event_len check (char_length(provider_event_id) between 1 and 160),
  constraint billing_pe_hash_len check (char_length(payload_hash) = 64)
);

create unique index if not exists billing_payment_events_provider_event_uidx
  on public.billing_payment_events (provider, provider_event_id);

create index if not exists billing_payment_events_org_created_idx
  on public.billing_payment_events (organization_id, created_at desc);

-- Checkout orders (server-computed amounts)
create table if not exists public.billing_checkout_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  plan_version_id text not null references public.billing_plan_versions (id),
  provider public.billing_provider not null default 'razorpay',
  provider_order_id text not null,
  amount_minor integer not null,
  currency text not null default 'INR',
  status text not null default 'created',
  idempotency_key text not null,
  actor_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint billing_co_amount_pos check (amount_minor > 0),
  constraint billing_co_currency check (currency = 'INR'),
  constraint billing_co_idem_len check (char_length(idempotency_key) between 8 and 160)
);

create unique index if not exists billing_checkout_orders_org_idem_uidx
  on public.billing_checkout_orders (organization_id, idempotency_key);

create unique index if not exists billing_checkout_orders_provider_order_uidx
  on public.billing_checkout_orders (provider, provider_order_id);

-- Invoices (immutable once paid/void/refunded via app logic)
create table if not exists public.billing_invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subscription_id uuid references public.billing_subscriptions (id) on delete set null,
  invoice_number text not null,
  status public.invoice_status not null default 'open',
  currency text not null default 'INR',
  subtotal_minor integer not null,
  tax_minor integer not null default 0,
  total_minor integer not null,
  tax_rate_bps integer,
  gstin text,
  lines jsonb not null default '[]'::jsonb,
  issued_at timestamptz not null default timezone('utc', now()),
  paid_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint billing_inv_number_len check (char_length(invoice_number) between 8 and 64),
  constraint billing_inv_amounts_nonneg check (
    subtotal_minor >= 0 and tax_minor >= 0 and total_minor >= 0
  ),
  constraint billing_inv_total_match check (total_minor = subtotal_minor + tax_minor),
  constraint billing_inv_currency check (currency = 'INR')
);

create unique index if not exists billing_invoices_number_uidx
  on public.billing_invoices (invoice_number);

create index if not exists billing_invoices_org_issued_idx
  on public.billing_invoices (organization_id, issued_at desc);

-- Usage meters (period aggregates + idempotent events)
create table if not exists public.billing_usage_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  meter text not null,
  quantity integer not null,
  idempotency_key text not null,
  period_start timestamptz not null,
  period_end timestamptz not null,
  occurred_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  constraint billing_usage_meter_check check (meter in ('leads', 'ai_credits', 'automation', 'seats')),
  constraint billing_usage_qty_pos check (quantity > 0),
  constraint billing_usage_period check (period_end > period_start),
  constraint billing_usage_idem_len check (char_length(idempotency_key) between 8 and 160)
);

create unique index if not exists billing_usage_events_org_idem_uidx
  on public.billing_usage_events (organization_id, idempotency_key);

create index if not exists billing_usage_events_org_period_idx
  on public.billing_usage_events (organization_id, meter, period_start, period_end);

-- GST / billing profile (CA approval gate in app; no unverified rates)
create table if not exists public.billing_profiles (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  legal_name text not null,
  billing_email text not null,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  state text not null,
  postal_code text not null,
  country text not null default 'IN',
  gstin text,
  tax_rate_bps integer,
  ca_approved boolean not null default false,
  updated_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  constraint billing_profile_country check (country = 'IN'),
  constraint billing_profile_gstin_len check (gstin is null or char_length(gstin) = 15),
  constraint billing_profile_tax_bps check (
    tax_rate_bps is null or (tax_rate_bps >= 0 and tax_rate_bps <= 10000)
  ),
  constraint billing_profile_tax_requires_ca check (
    tax_rate_bps is null or ca_approved = true
  )
);

create trigger billing_profiles_set_updated_at
  before update on public.billing_profiles
  for each row
  execute function public.set_updated_at();

-- Refund requests (no auto live provider execution in schema)
create table if not exists public.billing_refunds (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  invoice_id uuid not null references public.billing_invoices (id) on delete restrict,
  payment_id text not null,
  amount_minor integer not null,
  currency text not null default 'INR',
  reason text not null,
  status public.refund_status not null default 'requested',
  idempotency_key text not null,
  provider_refund_id text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint billing_refund_amount_pos check (amount_minor > 0),
  constraint billing_refund_currency check (currency = 'INR'),
  constraint billing_refund_reason_len check (char_length(reason) between 3 and 500),
  constraint billing_refund_idem_len check (char_length(idempotency_key) between 8 and 160)
);

create unique index if not exists billing_refunds_org_idem_uidx
  on public.billing_refunds (organization_id, idempotency_key);

create trigger billing_refunds_set_updated_at
  before update on public.billing_refunds
  for each row
  execute function public.set_updated_at();

-- Status transition guard for subscriptions
create or replace function public.billing_subscription_status_guard()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and old.status is distinct from new.status then
    if old.status = 'expired' and new.status not in ('expired') then
      raise exception 'invalid_subscription_transition';
    end if;
    if old.status = 'canceled' and new.status not in ('canceled', 'expired') then
      raise exception 'invalid_subscription_transition';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists billing_subscriptions_status_guard on public.billing_subscriptions;
create trigger billing_subscriptions_status_guard
  before update on public.billing_subscriptions
  for each row
  execute function public.billing_subscription_status_guard();

-- RLS: force + tenant isolation; deny anonymous
alter table public.billing_plan_versions enable row level security;
alter table public.billing_plan_versions force row level security;
alter table public.billing_subscriptions enable row level security;
alter table public.billing_subscriptions force row level security;
alter table public.billing_entitlements enable row level security;
alter table public.billing_entitlements force row level security;
alter table public.billing_payment_events enable row level security;
alter table public.billing_payment_events force row level security;
alter table public.billing_checkout_orders enable row level security;
alter table public.billing_checkout_orders force row level security;
alter table public.billing_invoices enable row level security;
alter table public.billing_invoices force row level security;
alter table public.billing_usage_events enable row level security;
alter table public.billing_usage_events force row level security;
alter table public.billing_profiles enable row level security;
alter table public.billing_profiles force row level security;
alter table public.billing_refunds enable row level security;
alter table public.billing_refunds force row level security;

-- Plans: readable by authenticated members (catalog); writes via service role only
create policy billing_plan_versions_select_auth
  on public.billing_plan_versions for select to authenticated
  using (true);

create policy billing_plan_versions_deny_write
  on public.billing_plan_versions for all to authenticated
  using (false)
  with check (false);

-- Subscriptions
create policy billing_subscriptions_select_member
  on public.billing_subscriptions for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy billing_subscriptions_deny_client_write
  on public.billing_subscriptions for all to authenticated
  using (false)
  with check (false);

-- Entitlements
create policy billing_entitlements_select_member
  on public.billing_entitlements for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy billing_entitlements_deny_client_write
  on public.billing_entitlements for all to authenticated
  using (false)
  with check (false);

-- Payment events: platform admin read; no client write
create policy billing_payment_events_select_admin_or_member
  on public.billing_payment_events for select to authenticated
  using (
    public.is_platform_admin()
    or (organization_id is not null and public.is_org_member(organization_id))
  );

create policy billing_payment_events_deny_client_write
  on public.billing_payment_events for all to authenticated
  using (false)
  with check (false);

-- Checkout orders
create policy billing_checkout_orders_select_member
  on public.billing_checkout_orders for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy billing_checkout_orders_deny_client_write
  on public.billing_checkout_orders for all to authenticated
  using (false)
  with check (false);

-- Invoices
create policy billing_invoices_select_member
  on public.billing_invoices for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy billing_invoices_deny_client_write
  on public.billing_invoices for all to authenticated
  using (false)
  with check (false);

-- Usage
create policy billing_usage_events_select_member
  on public.billing_usage_events for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy billing_usage_events_deny_client_write
  on public.billing_usage_events for all to authenticated
  using (false)
  with check (false);

-- Profiles: members read; owners/admins update via RPC preferred — deny direct write
create policy billing_profiles_select_member
  on public.billing_profiles for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy billing_profiles_deny_client_write
  on public.billing_profiles for all to authenticated
  using (false)
  with check (false);

-- Refunds
create policy billing_refunds_select_member
  on public.billing_refunds for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy billing_refunds_deny_client_write
  on public.billing_refunds for all to authenticated
  using (false)
  with check (false);

-- Draft plan seeds — prices_approved = false (BUSINESS_RULES unvalidated)
insert into public.billing_plan_versions (
  id, code, name, version, interval, amount_minor, currency, prices_approved, entitlements, active
) values
  (
    'plan_starter_month_v1', 'starter', 'Starter', 1, 'month', 99900, 'INR', false,
    '{"seats":3,"leadsPerMonth":500,"aiCreditsPerMonth":100,"features":["crm","pipeline","follow_ups"]}'::jsonb,
    true
  ),
  (
    'plan_starter_year_v1', 'starter', 'Starter', 1, 'year', 999900, 'INR', false,
    '{"seats":3,"leadsPerMonth":500,"aiCreditsPerMonth":100,"features":["crm","pipeline","follow_ups"]}'::jsonb,
    true
  ),
  (
    'plan_growth_month_v1', 'growth', 'Growth', 1, 'month', 499900, 'INR', false,
    '{"seats":10,"leadsPerMonth":5000,"aiCreditsPerMonth":1000,"features":["crm","pipeline","follow_ups","instagram","whatsapp","studio"]}'::jsonb,
    true
  ),
  (
    'plan_growth_year_v1', 'growth', 'Growth', 1, 'year', 4999900, 'INR', false,
    '{"seats":10,"leadsPerMonth":5000,"aiCreditsPerMonth":1000,"features":["crm","pipeline","follow_ups","instagram","whatsapp","studio"]}'::jsonb,
    true
  )
on conflict (id) do nothing;

-- Keep billing_live / payments_provider false
insert into public.platform_feature_flags (key, enabled, description)
values
  ('billing_live', false, 'Live charges and pricing mutations'),
  ('payments_provider', false, 'Approved payment provider wired')
on conflict (key) do update
  set description = excluded.description;
