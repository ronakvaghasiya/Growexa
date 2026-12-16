-- Batch L: Creator tools + local marketplace mutations (no fake GMV).
-- Rate calculator snapshots, creator invoices, collab contracts, wallet ledger,
-- referral codes. Payouts / Razorpay stay fail-closed until provider gates.

-- ---------------------------------------------------------------------------
-- Collaboration rate calculator snapshots (self-serve estimates — not verified reach)
-- ---------------------------------------------------------------------------

create table if not exists public.creator_rate_snapshots (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null,
  content_type text not null,
  followers_self_reported bigint,
  engagement_rate_bps integer,
  suggested_rate_minor integer not null,
  currency text not null default 'INR',
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint creator_rate_platform_len check (char_length(platform) between 1 and 40),
  constraint creator_rate_content_len check (char_length(content_type) between 1 and 64),
  constraint creator_rate_followers_nonneg check (
    followers_self_reported is null or followers_self_reported >= 0
  ),
  constraint creator_rate_eng_bps check (
    engagement_rate_bps is null
    or (engagement_rate_bps >= 0 and engagement_rate_bps <= 10000)
  ),
  constraint creator_rate_suggested_pos check (suggested_rate_minor > 0),
  constraint creator_rate_currency_inr check (currency = 'INR'),
  constraint creator_rate_notes_len check (notes is null or char_length(notes) between 1 and 1000)
);

create index if not exists creator_rate_snapshots_org_idx
  on public.creator_rate_snapshots (organization_id, created_at desc);

alter table public.creator_rate_snapshots enable row level security;

create policy creator_rate_snapshots_select on public.creator_rate_snapshots
  for select to authenticated
  using (public.is_org_member(organization_id));

create policy creator_rate_snapshots_insert on public.creator_rate_snapshots
  for insert to authenticated
  with check (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );

create policy creator_rate_snapshots_delete on public.creator_rate_snapshots
  for delete to authenticated
  using (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- Creator invoices (PDF-ready JSON payload; not platform billing invoices)
-- ---------------------------------------------------------------------------

create table if not exists public.creator_invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  invoice_number text not null,
  client_name text not null,
  client_email text,
  line_items jsonb not null default '[]'::jsonb,
  subtotal_minor integer not null,
  tax_minor integer not null default 0,
  total_minor integer not null,
  currency text not null default 'INR',
  status text not null default 'draft',
  issued_at timestamptz,
  due_at timestamptz,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint creator_invoice_number_len check (char_length(invoice_number) between 1 and 64),
  constraint creator_invoice_client_len check (char_length(client_name) between 1 and 200),
  constraint creator_invoice_currency_inr check (currency = 'INR'),
  constraint creator_invoice_status check (status in ('draft', 'issued', 'paid', 'void')),
  constraint creator_invoice_amounts check (
    subtotal_minor >= 0 and tax_minor >= 0 and total_minor >= 0
  )
);

create unique index if not exists creator_invoices_org_number_uidx
  on public.creator_invoices (organization_id, invoice_number);

create index if not exists creator_invoices_org_idx
  on public.creator_invoices (organization_id, created_at desc);

create trigger creator_invoices_set_updated_at
  before update on public.creator_invoices
  for each row
  execute function public.set_updated_at();

alter table public.creator_invoices enable row level security;

create policy creator_invoices_select on public.creator_invoices
  for select to authenticated
  using (public.is_org_member(organization_id));

create policy creator_invoices_insert on public.creator_invoices
  for insert to authenticated
  with check (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );

create policy creator_invoices_update on public.creator_invoices
  for update to authenticated
  using (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  )
  with check (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- Collaboration contracts (draft templates — not legally executed e-sign)
-- ---------------------------------------------------------------------------

create table if not exists public.creator_collab_contracts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  counterparty_name text not null,
  body_markdown text not null,
  fee_minor integer,
  currency text not null default 'INR',
  status text not null default 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint creator_contract_title_len check (char_length(title) between 1 and 200),
  constraint creator_contract_counterparty_len check (char_length(counterparty_name) between 1 and 200),
  constraint creator_contract_body_len check (char_length(body_markdown) between 1 and 50000),
  constraint creator_contract_currency_inr check (currency = 'INR'),
  constraint creator_contract_status check (status in ('draft', 'sent', 'accepted', 'void')),
  constraint creator_contract_fee_pos check (fee_minor is null or fee_minor > 0)
);

create index if not exists creator_collab_contracts_org_idx
  on public.creator_collab_contracts (organization_id, created_at desc);

create trigger creator_collab_contracts_set_updated_at
  before update on public.creator_collab_contracts
  for each row
  execute function public.set_updated_at();

alter table public.creator_collab_contracts enable row level security;

create policy creator_collab_contracts_select on public.creator_collab_contracts
  for select to authenticated
  using (public.is_org_member(organization_id));

create policy creator_collab_contracts_insert on public.creator_collab_contracts
  for insert to authenticated
  with check (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );

create policy creator_collab_contracts_update on public.creator_collab_contracts
  for update to authenticated
  using (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  )
  with check (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- Creator wallet ledger (architecture — payouts require Razorpay gate)
-- ---------------------------------------------------------------------------

create table if not exists public.creator_wallet_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  currency text not null default 'INR',
  created_at timestamptz not null default timezone('utc', now()),
  constraint creator_wallet_currency_inr check (currency = 'INR'),
  constraint creator_wallet_org_unique unique (organization_id)
);

create table if not exists public.creator_wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.creator_wallet_accounts (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  entry_type text not null,
  amount_minor integer not null,
  currency text not null default 'INR',
  reference_type text,
  reference_id uuid,
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint creator_wallet_entry_type check (
    entry_type in ('credit', 'debit', 'hold', 'release', 'payout_pending', 'payout_settled', 'adjustment')
  ),
  constraint creator_wallet_amount_nonzero check (amount_minor <> 0),
  constraint creator_wallet_currency_inr check (currency = 'INR')
);

create index if not exists creator_wallet_ledger_org_idx
  on public.creator_wallet_ledger (organization_id, created_at desc);

alter table public.creator_wallet_accounts enable row level security;
alter table public.creator_wallet_ledger enable row level security;

create policy creator_wallet_accounts_select on public.creator_wallet_accounts
  for select to authenticated
  using (public.is_org_member(organization_id));

create policy creator_wallet_accounts_insert on public.creator_wallet_accounts
  for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy creator_wallet_ledger_select on public.creator_wallet_ledger
  for select to authenticated
  using (public.is_org_member(organization_id));

-- Ledger writes via service role / future payout jobs only (no authenticated insert).

-- ---------------------------------------------------------------------------
-- Referral codes (runtime workflow — rewards unsettled until billingLive)
-- ---------------------------------------------------------------------------

create table if not exists public.creator_referral_codes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  code text not null,
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  constraint creator_referral_code_fmt check (code ~ '^[A-Z0-9-]{4,24}$')
);

create unique index if not exists creator_referral_codes_code_uidx
  on public.creator_referral_codes (code);

create unique index if not exists creator_referral_codes_org_uidx
  on public.creator_referral_codes (organization_id);

alter table public.creator_referral_codes enable row level security;

create policy creator_referral_codes_select on public.creator_referral_codes
  for select to authenticated
  using (public.is_org_member(organization_id));

create policy creator_referral_codes_insert on public.creator_referral_codes
  for insert to authenticated
  with check (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );

create policy creator_referral_codes_update on public.creator_referral_codes
  for update to authenticated
  using (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  )
  with check (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );
