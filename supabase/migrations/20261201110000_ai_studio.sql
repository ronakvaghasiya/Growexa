-- Growexa SCRUM-13 / AI Studio: credits, generation history, usage insert path

-- Credit accounts (tenant-scoped)
create table if not exists public.ai_credit_accounts (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  balance integer not null default 0,
  reserved integer not null default 0,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint ai_credit_balance_nonneg check (balance >= 0),
  constraint ai_credit_reserved_nonneg check (reserved >= 0),
  constraint ai_credit_reserved_lte_balance check (reserved <= balance)
);

create trigger ai_credit_accounts_set_updated_at
  before update on public.ai_credit_accounts
  for each row
  execute function public.set_updated_at();

-- Credit ledger with idempotency
create table if not exists public.ai_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  tx_type text not null,
  amount integer not null,
  idempotency_key text not null,
  reservation_id uuid,
  actor_user_id uuid references auth.users (id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint ai_credit_tx_type_check check (tx_type in ('grant', 'reserve', 'settle', 'release')),
  constraint ai_credit_amount_pos check (amount > 0),
  constraint ai_credit_idem_len check (char_length(idempotency_key) between 1 and 160)
);

create unique index if not exists ai_credit_ledger_idem_uidx
  on public.ai_credit_ledger (organization_id, idempotency_key);

create index if not exists ai_credit_ledger_org_created_idx
  on public.ai_credit_ledger (organization_id, created_at desc);

-- Generation history (editable results; avoid raw sensitive prompts)
create table if not exists public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  tool text not null,
  language text not null default 'en',
  prompt_summary text,
  output_json jsonb not null default '{}'::jsonb,
  model text,
  input_tokens integer,
  output_tokens integer,
  credit_cost integer not null default 0,
  status text not null,
  error_code text,
  reservation_id text,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint ai_gen_tool_len check (char_length(tool) between 1 and 80),
  constraint ai_gen_lang_len check (char_length(language) between 2 and 8),
  constraint ai_gen_prompt_summary_len check (prompt_summary is null or char_length(prompt_summary) <= 240),
  constraint ai_gen_status_len check (char_length(status) between 1 and 40),
  constraint ai_gen_tokens_nonneg check (
    (input_tokens is null or input_tokens >= 0)
    and (output_tokens is null or output_tokens >= 0)
  ),
  constraint ai_gen_credit_nonneg check (credit_cost >= 0)
);

create trigger ai_generations_set_updated_at
  before update on public.ai_generations
  for each row
  execute function public.set_updated_at();

create index if not exists ai_generations_org_created_idx
  on public.ai_generations (organization_id, created_at desc)
  where deleted_at is null;

create index if not exists ai_generations_org_tool_idx
  on public.ai_generations (organization_id, tool, created_at desc)
  where deleted_at is null;

-- Allow authenticated org members to insert their own usage events (server actions path)
drop policy if exists ai_usage_deny_client_write on public.ai_usage_events;
create policy ai_usage_insert_member
  on public.ai_usage_events for insert to authenticated
  with check (public.is_org_member(organization_id));

-- Atomic credit helpers (tenant-scoped; SECURITY INVOKER)
create or replace function public.ai_credit_reserve(
  p_organization_id uuid,
  p_amount integer,
  p_idempotency_key text,
  p_actor uuid default null
)
returns table (ok boolean, error_code text, reservation_id uuid, balance integer, reserved integer)
language plpgsql
as $$
declare
  v_existing public.ai_credit_ledger%rowtype;
  v_res uuid;
  v_balance integer;
  v_reserved integer;
begin
  if p_amount is null or p_amount <= 0 then
    return query select false, 'invalid_amount'::text, null::uuid, 0, 0;
    return;
  end if;

  select * into v_existing
  from public.ai_credit_ledger
  where organization_id = p_organization_id and idempotency_key = p_idempotency_key;

  if found then
    select a.balance, a.reserved into v_balance, v_reserved
    from public.ai_credit_accounts a where a.organization_id = p_organization_id;
    return query select true, null::text, v_existing.reservation_id, coalesce(v_balance,0), coalesce(v_reserved,0);
    return;
  end if;

  insert into public.ai_credit_accounts (organization_id, balance, reserved)
  values (p_organization_id, 0, 0)
  on conflict (organization_id) do nothing;

  select a.balance, a.reserved into v_balance, v_reserved
  from public.ai_credit_accounts a
  where a.organization_id = p_organization_id
  for update;

  if v_balance - v_reserved < p_amount then
    return query select false, 'insufficient_balance'::text, null::uuid, v_balance, v_reserved;
    return;
  end if;

  v_res := gen_random_uuid();
  update public.ai_credit_accounts
    set reserved = reserved + p_amount
    where organization_id = p_organization_id;

  insert into public.ai_credit_ledger (
    organization_id, tx_type, amount, idempotency_key, reservation_id, actor_user_id
  ) values (
    p_organization_id, 'reserve', p_amount, p_idempotency_key, v_res, p_actor
  );

  select a.balance, a.reserved into v_balance, v_reserved
  from public.ai_credit_accounts a where a.organization_id = p_organization_id;

  return query select true, null::text, v_res, v_balance, v_reserved;
end;
$$;

create or replace function public.ai_credit_settle(
  p_organization_id uuid,
  p_reservation_id uuid,
  p_idempotency_key text,
  p_actor uuid default null
)
returns table (ok boolean, error_code text, balance integer, reserved integer)
language plpgsql
as $$
declare
  v_existing public.ai_credit_ledger%rowtype;
  v_reserve public.ai_credit_ledger%rowtype;
  v_settled boolean;
  v_released boolean;
  v_balance integer;
  v_reserved integer;
begin
  select * into v_existing
  from public.ai_credit_ledger
  where organization_id = p_organization_id and idempotency_key = p_idempotency_key;
  if found then
    select a.balance, a.reserved into v_balance, v_reserved
    from public.ai_credit_accounts a where a.organization_id = p_organization_id;
    return query select true, null::text, coalesce(v_balance,0), coalesce(v_reserved,0);
    return;
  end if;

  select * into v_reserve
  from public.ai_credit_ledger
  where organization_id = p_organization_id
    and reservation_id = p_reservation_id
    and tx_type = 'reserve'
  limit 1;

  if not found then
    return query select false, 'unknown_reservation'::text, 0, 0;
    return;
  end if;

  select exists(
    select 1 from public.ai_credit_ledger
    where organization_id = p_organization_id
      and reservation_id = p_reservation_id
      and tx_type = 'settle'
  ) into v_settled;
  if v_settled then
    return query select false, 'already_settled'::text, 0, 0;
    return;
  end if;

  select exists(
    select 1 from public.ai_credit_ledger
    where organization_id = p_organization_id
      and reservation_id = p_reservation_id
      and tx_type = 'release'
  ) into v_released;
  if v_released then
    return query select false, 'already_released'::text, 0, 0;
    return;
  end if;

  update public.ai_credit_accounts
    set reserved = reserved - v_reserve.amount,
        balance = balance - v_reserve.amount
    where organization_id = p_organization_id;

  insert into public.ai_credit_ledger (
    organization_id, tx_type, amount, idempotency_key, reservation_id, actor_user_id
  ) values (
    p_organization_id, 'settle', v_reserve.amount, p_idempotency_key, p_reservation_id, p_actor
  );

  select a.balance, a.reserved into v_balance, v_reserved
  from public.ai_credit_accounts a where a.organization_id = p_organization_id;

  return query select true, null::text, v_balance, v_reserved;
end;
$$;

create or replace function public.ai_credit_release(
  p_organization_id uuid,
  p_reservation_id uuid,
  p_idempotency_key text,
  p_actor uuid default null
)
returns table (ok boolean, error_code text, balance integer, reserved integer)
language plpgsql
as $$
declare
  v_existing public.ai_credit_ledger%rowtype;
  v_reserve public.ai_credit_ledger%rowtype;
  v_settled boolean;
  v_released boolean;
  v_balance integer;
  v_reserved integer;
begin
  select * into v_existing
  from public.ai_credit_ledger
  where organization_id = p_organization_id and idempotency_key = p_idempotency_key;
  if found then
    select a.balance, a.reserved into v_balance, v_reserved
    from public.ai_credit_accounts a where a.organization_id = p_organization_id;
    return query select true, null::text, coalesce(v_balance,0), coalesce(v_reserved,0);
    return;
  end if;

  select * into v_reserve
  from public.ai_credit_ledger
  where organization_id = p_organization_id
    and reservation_id = p_reservation_id
    and tx_type = 'reserve'
  limit 1;

  if not found then
    return query select false, 'unknown_reservation'::text, 0, 0;
    return;
  end if;

  select exists(
    select 1 from public.ai_credit_ledger
    where organization_id = p_organization_id
      and reservation_id = p_reservation_id
      and tx_type = 'settle'
  ) into v_settled;
  if v_settled then
    return query select false, 'already_settled'::text, 0, 0;
    return;
  end if;

  select exists(
    select 1 from public.ai_credit_ledger
    where organization_id = p_organization_id
      and reservation_id = p_reservation_id
      and tx_type = 'release'
  ) into v_released;
  if v_released then
    return query select false, 'already_released'::text, 0, 0;
    return;
  end if;

  update public.ai_credit_accounts
    set reserved = reserved - v_reserve.amount
    where organization_id = p_organization_id;

  insert into public.ai_credit_ledger (
    organization_id, tx_type, amount, idempotency_key, reservation_id, actor_user_id
  ) values (
    p_organization_id, 'release', v_reserve.amount, p_idempotency_key, p_reservation_id, p_actor
  );

  select a.balance, a.reserved into v_balance, v_reserved
  from public.ai_credit_accounts a where a.organization_id = p_organization_id;

  return query select true, null::text, v_balance, v_reserved;
end;
$$;

create or replace function public.ai_credit_grant(
  p_organization_id uuid,
  p_amount integer,
  p_idempotency_key text,
  p_actor uuid default null
)
returns table (ok boolean, error_code text, balance integer, reserved integer)
language plpgsql
as $$
declare
  v_existing public.ai_credit_ledger%rowtype;
  v_balance integer;
  v_reserved integer;
begin
  if p_amount is null or p_amount <= 0 then
    return query select false, 'invalid_amount'::text, 0, 0;
    return;
  end if;

  select * into v_existing
  from public.ai_credit_ledger
  where organization_id = p_organization_id and idempotency_key = p_idempotency_key;
  if found then
    select a.balance, a.reserved into v_balance, v_reserved
    from public.ai_credit_accounts a where a.organization_id = p_organization_id;
    return query select true, null::text, coalesce(v_balance,0), coalesce(v_reserved,0);
    return;
  end if;

  insert into public.ai_credit_accounts (organization_id, balance, reserved)
  values (p_organization_id, p_amount, 0)
  on conflict (organization_id) do update
    set balance = public.ai_credit_accounts.balance + excluded.balance;

  insert into public.ai_credit_ledger (
    organization_id, tx_type, amount, idempotency_key, actor_user_id
  ) values (
    p_organization_id, 'grant', p_amount, p_idempotency_key, p_actor
  );

  select a.balance, a.reserved into v_balance, v_reserved
  from public.ai_credit_accounts a where a.organization_id = p_organization_id;

  return query select true, null::text, v_balance, v_reserved;
end;
$$;

-- RLS: credit accounts
alter table public.ai_credit_accounts enable row level security;
alter table public.ai_credit_accounts force row level security;

create policy ai_credit_accounts_select_member
  on public.ai_credit_accounts for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ai_credit_accounts_upsert_member
  on public.ai_credit_accounts for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy ai_credit_accounts_update_member
  on public.ai_credit_accounts for update to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

-- RLS: credit ledger
alter table public.ai_credit_ledger enable row level security;
alter table public.ai_credit_ledger force row level security;

create policy ai_credit_ledger_select_member
  on public.ai_credit_ledger for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ai_credit_ledger_insert_member
  on public.ai_credit_ledger for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy ai_credit_ledger_deny_update
  on public.ai_credit_ledger for update to authenticated
  using (false);

create policy ai_credit_ledger_deny_delete
  on public.ai_credit_ledger for delete to authenticated
  using (false);

-- RLS: generations
alter table public.ai_generations enable row level security;
alter table public.ai_generations force row level security;

create policy ai_generations_select_member
  on public.ai_generations for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ai_generations_insert_member
  on public.ai_generations for insert to authenticated
  with check (public.is_org_member(organization_id));

create policy ai_generations_update_member
  on public.ai_generations for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy ai_generations_delete_owner_admin
  on public.ai_generations for delete to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );
