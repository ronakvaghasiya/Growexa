-- Batch H — manual/estimated settlement notes (ops honesty).
-- Does NOT mark earnings/settlements paid via Razorpay or flip paymentsProvider.
-- Notes are admin-only audit trail; empty ledgers stay ₹0.

create type public.settlement_note_kind as enum ('manual', 'estimated');

create table if not exists public.platform_settlement_notes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete set null,
  earnings_ledger_id uuid references public.marketplace_earnings_ledger (id) on delete set null,
  campaign_settlement_id uuid references public.campaign_settlements (id) on delete set null,
  kind public.settlement_note_kind not null default 'estimated',
  note text not null,
  amount_minor integer,
  currency text not null default 'INR',
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  constraint platform_settlement_notes_note_len check (char_length(note) between 1 and 500),
  constraint platform_settlement_notes_currency_inr check (currency = 'INR'),
  constraint platform_settlement_notes_amount_nonneg check (
    amount_minor is null or amount_minor >= 0
  ),
  constraint platform_settlement_notes_ref_present check (
    earnings_ledger_id is not null
    or campaign_settlement_id is not null
    or organization_id is not null
  )
);

create index if not exists platform_settlement_notes_created_idx
  on public.platform_settlement_notes (created_at desc);

create index if not exists platform_settlement_notes_org_idx
  on public.platform_settlement_notes (organization_id, created_at desc)
  where organization_id is not null;

alter table public.platform_settlement_notes enable row level security;
alter table public.platform_settlement_notes force row level security;

create policy platform_settlement_notes_select_admin
  on public.platform_settlement_notes
  for select
  to authenticated
  using (public.is_platform_admin());

create policy platform_settlement_notes_deny_insert
  on public.platform_settlement_notes
  for insert
  to authenticated
  with check (false);

create policy platform_settlement_notes_deny_update
  on public.platform_settlement_notes
  for update
  to authenticated
  using (false);

create policy platform_settlement_notes_deny_delete
  on public.platform_settlement_notes
  for delete
  to authenticated
  using (false);

create or replace function public.admin_create_settlement_note(
  p_note text,
  p_kind public.settlement_note_kind,
  p_organization_id uuid default null,
  p_earnings_ledger_id uuid default null,
  p_campaign_settlement_id uuid default null,
  p_amount_minor integer default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_note text;
  v_kind public.settlement_note_kind;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_note := left(public.cms_sanitize_plain_text(p_note), 500);
  if char_length(v_note) < 1 then
    raise exception 'invalid_note' using errcode = '22023';
  end if;

  -- Provider-off path must stay estimated; never claim Razorpay payout success.
  if p_kind = 'manual'::public.settlement_note_kind then
    v_kind := 'manual'::public.settlement_note_kind;
  else
    v_kind := 'estimated'::public.settlement_note_kind;
  end if;

  if p_amount_minor is not null and p_amount_minor < 0 then
    raise exception 'invalid_amount' using errcode = '22023';
  end if;

  if p_earnings_ledger_id is null
     and p_campaign_settlement_id is null
     and p_organization_id is null then
    raise exception 'ref_required' using errcode = '22023';
  end if;

  if p_earnings_ledger_id is not null then
    if not exists (
      select 1 from public.marketplace_earnings_ledger where id = p_earnings_ledger_id
    ) then
      raise exception 'earnings_not_found' using errcode = 'P0002';
    end if;
  end if;

  if p_campaign_settlement_id is not null then
    if not exists (
      select 1 from public.campaign_settlements where id = p_campaign_settlement_id
    ) then
      raise exception 'settlement_not_found' using errcode = 'P0002';
    end if;
  end if;

  insert into public.platform_settlement_notes (
    organization_id,
    earnings_ledger_id,
    campaign_settlement_id,
    kind,
    note,
    amount_minor,
    currency,
    created_by
  ) values (
    p_organization_id,
    p_earnings_ledger_id,
    p_campaign_settlement_id,
    v_kind,
    v_note,
    p_amount_minor,
    'INR',
    auth.uid()
  )
  returning id into v_id;

  perform public.admin_write_audit(
    'settlement_note.create',
    'platform_settlement_note',
    v_id,
    p_organization_id,
    jsonb_build_object(
      'kind', v_kind::text,
      'has_earnings_ref', p_earnings_ledger_id is not null,
      'has_settlement_ref', p_campaign_settlement_id is not null,
      'amount_minor', p_amount_minor
    ),
    'success'
  );

  return v_id;
end;
$$;

revoke all on function public.admin_create_settlement_note(
  text, public.settlement_note_kind, uuid, uuid, uuid, integer
) from public;
grant execute on function public.admin_create_settlement_note(
  text, public.settlement_note_kind, uuid, uuid, uuid, integer
) to authenticated;
