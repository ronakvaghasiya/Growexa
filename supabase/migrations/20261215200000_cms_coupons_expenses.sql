-- Batch D: CMS draft/publish, coupon catalog + atomic redeem, platform expense ledger.
-- Does NOT flip billing_live / marketplace_live / finance P&L. Public CMS reads published only.

-- ---------------------------------------------------------------------------
-- CMS
-- ---------------------------------------------------------------------------

create type public.cms_document_kind as enum ('blog', 'page', 'faq');
create type public.cms_document_status as enum ('draft', 'published', 'archived');

create table if not exists public.cms_documents (
  id uuid primary key default gen_random_uuid(),
  kind public.cms_document_kind not null default 'blog',
  slug text not null,
  title text not null,
  summary text not null default '',
  body text not null default '',
  status public.cms_document_status not null default 'draft',
  version integer not null default 1,
  published_at timestamptz,
  created_by uuid not null references auth.users (id) on delete restrict,
  updated_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint cms_documents_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint cms_documents_slug_len check (char_length(slug) between 1 and 120),
  constraint cms_documents_title_len check (char_length(title) between 1 and 200),
  constraint cms_documents_summary_len check (char_length(summary) <= 500),
  constraint cms_documents_body_len check (char_length(body) <= 50000),
  constraint cms_documents_version_pos check (version >= 1),
  constraint cms_documents_published_at_consistency check (
    (status = 'published' and published_at is not null)
    or (status <> 'published')
  )
);

create unique index if not exists cms_documents_kind_slug_uidx
  on public.cms_documents (kind, slug);

create index if not exists cms_documents_status_idx
  on public.cms_documents (status, kind, published_at desc nulls last);

create trigger cms_documents_set_updated_at
  before update on public.cms_documents
  for each row
  execute function public.set_updated_at();

create table if not exists public.cms_document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.cms_documents (id) on delete cascade,
  version integer not null,
  title text not null,
  summary text not null,
  body text not null,
  status_snapshot public.cms_document_status not null,
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  constraint cms_document_versions_version_pos check (version >= 1),
  constraint cms_document_versions_unique unique (document_id, version)
);

create index if not exists cms_document_versions_doc_idx
  on public.cms_document_versions (document_id, version desc);

alter table public.cms_documents enable row level security;
alter table public.cms_documents force row level security;
alter table public.cms_document_versions enable row level security;
alter table public.cms_document_versions force row level security;

-- Public + authenticated may read published documents only (blog / pages / faq).
create policy cms_documents_select_published
  on public.cms_documents
  for select
  to anon, authenticated
  using (status = 'published' or public.is_platform_admin());

create policy cms_documents_deny_insert
  on public.cms_documents
  for insert
  to authenticated
  with check (false);

create policy cms_documents_deny_update
  on public.cms_documents
  for update
  to authenticated
  using (false);

create policy cms_documents_deny_delete
  on public.cms_documents
  for delete
  to authenticated
  using (false);

create policy cms_document_versions_select_admin
  on public.cms_document_versions
  for select
  to authenticated
  using (public.is_platform_admin());

create policy cms_document_versions_deny_write
  on public.cms_document_versions
  for insert
  to authenticated
  with check (false);

create policy cms_document_versions_deny_update
  on public.cms_document_versions
  for update
  to authenticated
  using (false);

create policy cms_document_versions_deny_delete
  on public.cms_document_versions
  for delete
  to authenticated
  using (false);

create or replace function public.cms_sanitize_plain_text(p_raw text)
returns text
language plpgsql
immutable
as $$
declare
  v text := coalesce(p_raw, '');
begin
  v := regexp_replace(v, '<script[^>]*>[\s\S]*?</script>', '', 'gi');
  v := regexp_replace(v, '<[^>]+>', '', 'g');
  v := regexp_replace(v, E'[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F]', '', 'g');
  return trim(v);
end;
$$;

revoke all on function public.cms_sanitize_plain_text(text) from public;
grant execute on function public.cms_sanitize_plain_text(text) to authenticated;

create or replace function public.admin_upsert_cms_document(
  p_id uuid,
  p_kind public.cms_document_kind,
  p_slug text,
  p_title text,
  p_summary text,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_slug text;
  v_title text;
  v_summary text;
  v_body text;
  v_version integer;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_slug := lower(trim(coalesce(p_slug, '')));
  v_title := public.cms_sanitize_plain_text(p_title);
  v_summary := public.cms_sanitize_plain_text(p_summary);
  v_body := public.cms_sanitize_plain_text(p_body);

  if v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' or char_length(v_slug) > 120 then
    raise exception 'invalid_slug' using errcode = '22023';
  end if;
  if char_length(v_title) < 1 or char_length(v_title) > 200 then
    raise exception 'invalid_title' using errcode = '22023';
  end if;
  if char_length(v_summary) > 500 or char_length(v_body) > 50000 then
    raise exception 'invalid_content' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.cms_documents (
      kind, slug, title, summary, body, status, version, created_by, updated_by
    ) values (
      p_kind, v_slug, v_title, v_summary, v_body, 'draft', 1, auth.uid(), auth.uid()
    )
    returning id, version into v_id, v_version;
  else
    update public.cms_documents
      set kind = p_kind,
          slug = v_slug,
          title = v_title,
          summary = v_summary,
          body = v_body,
          version = version + 1,
          updated_by = auth.uid()
    where id = p_id
      and status <> 'archived'
    returning id, version into v_id, v_version;

    if v_id is null then
      raise exception 'document_not_found' using errcode = 'P0002';
    end if;
  end if;

  insert into public.cms_document_versions (
    document_id, version, title, summary, body, status_snapshot, created_by
  )
  select v_id, v_version, title, summary, body, status, auth.uid()
  from public.cms_documents
  where id = v_id;

  perform public.admin_write_audit(
    case when p_id is null then 'cms.create' else 'cms.update' end,
    'cms_document',
    v_id,
    null,
    jsonb_build_object('kind', p_kind::text, 'slug', v_slug, 'version', v_version),
    'success'
  );

  return v_id;
end;
$$;

revoke all on function public.admin_upsert_cms_document(
  uuid, public.cms_document_kind, text, text, text, text
) from public;
grant execute on function public.admin_upsert_cms_document(
  uuid, public.cms_document_kind, text, text, text, text
) to authenticated;

create or replace function public.admin_set_cms_document_status(
  p_id uuid,
  p_status public.cms_document_status
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
  v_from public.cms_document_status;
  v_version integer;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_status not in (
    'draft'::public.cms_document_status,
    'published'::public.cms_document_status,
    'archived'::public.cms_document_status
  ) then
    raise exception 'invalid_status' using errcode = '22023';
  end if;

  select status, slug into v_from, v_slug
  from public.cms_documents
  where id = p_id;

  if v_slug is null then
    raise exception 'document_not_found' using errcode = 'P0002';
  end if;

  if v_from = 'archived' and p_status <> 'archived' then
    raise exception 'archived_immutable' using errcode = '22023';
  end if;

  update public.cms_documents
    set status = p_status,
        published_at = case
          when p_status = 'published' then coalesce(published_at, timezone('utc', now()))
          else published_at
        end,
        version = version + 1,
        updated_by = auth.uid()
  where id = p_id
  returning version into v_version;

  insert into public.cms_document_versions (
    document_id, version, title, summary, body, status_snapshot, created_by
  )
  select id, v_version, title, summary, body, status, auth.uid()
  from public.cms_documents
  where id = p_id;

  perform public.admin_write_audit(
    'cms.status',
    'cms_document',
    p_id,
    null,
    jsonb_build_object('from', v_from::text, 'to', p_status::text, 'slug', v_slug),
    'success'
  );
end;
$$;

revoke all on function public.admin_set_cms_document_status(
  uuid, public.cms_document_status
) from public;
grant execute on function public.admin_set_cms_document_status(
  uuid, public.cms_document_status
) to authenticated;

-- ---------------------------------------------------------------------------
-- Coupons (catalog + redemptions; checkout UI stays billingLive-gated)
-- ---------------------------------------------------------------------------

create type public.coupon_discount_type as enum ('percent', 'fixed');

create table if not exists public.billing_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  discount_type public.coupon_discount_type not null,
  percent_off numeric(5, 2),
  amount_off_paise integer,
  currency text not null default 'INR',
  max_redemptions integer,
  redemption_count integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  allow_stacking boolean not null default false,
  active boolean not null default true,
  notes text not null default '',
  created_by uuid not null references auth.users (id) on delete restrict,
  updated_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint billing_coupons_code_format check (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  constraint billing_coupons_currency_len check (char_length(currency) = 3),
  constraint billing_coupons_percent_check check (
    (discount_type = 'percent' and percent_off is not null and percent_off > 0 and percent_off <= 100
      and amount_off_paise is null)
    or (discount_type = 'fixed' and amount_off_paise is not null and amount_off_paise > 0
      and percent_off is null)
  ),
  constraint billing_coupons_max_redemptions_check check (
    max_redemptions is null or max_redemptions > 0
  ),
  constraint billing_coupons_redemption_count_check check (redemption_count >= 0),
  constraint billing_coupons_window_check check (
    starts_at is null or ends_at is null or starts_at < ends_at
  ),
  constraint billing_coupons_notes_len check (char_length(notes) <= 500)
);

create unique index if not exists billing_coupons_code_uidx
  on public.billing_coupons (upper(code));

create trigger billing_coupons_set_updated_at
  before update on public.billing_coupons
  for each row
  execute function public.set_updated_at();

create table if not exists public.billing_coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.billing_coupons (id) on delete restrict,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  redeemed_by uuid not null references auth.users (id) on delete restrict,
  redeemed_at timestamptz not null default timezone('utc', now()),
  constraint billing_coupon_redemptions_org_unique unique (coupon_id, organization_id)
);

create index if not exists billing_coupon_redemptions_coupon_idx
  on public.billing_coupon_redemptions (coupon_id, redeemed_at desc);

alter table public.billing_coupons enable row level security;
alter table public.billing_coupons force row level security;
alter table public.billing_coupon_redemptions enable row level security;
alter table public.billing_coupon_redemptions force row level security;

create policy billing_coupons_select_admin
  on public.billing_coupons
  for select
  to authenticated
  using (public.is_platform_admin());

create policy billing_coupons_deny_write
  on public.billing_coupons
  for insert
  to authenticated
  with check (false);

create policy billing_coupons_deny_update
  on public.billing_coupons
  for update
  to authenticated
  using (false);

create policy billing_coupons_deny_delete
  on public.billing_coupons
  for delete
  to authenticated
  using (false);

create policy billing_coupon_redemptions_select
  on public.billing_coupon_redemptions
  for select
  to authenticated
  using (
    public.is_platform_admin()
    or public.is_org_member(organization_id)
  );

create policy billing_coupon_redemptions_deny_write
  on public.billing_coupon_redemptions
  for insert
  to authenticated
  with check (false);

create policy billing_coupon_redemptions_deny_update
  on public.billing_coupon_redemptions
  for update
  to authenticated
  using (false);

create policy billing_coupon_redemptions_deny_delete
  on public.billing_coupon_redemptions
  for delete
  to authenticated
  using (false);

create or replace function public.admin_upsert_coupon(
  p_id uuid,
  p_code text,
  p_discount_type public.coupon_discount_type,
  p_percent_off numeric,
  p_amount_off_paise integer,
  p_currency text,
  p_max_redemptions integer,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_allow_stacking boolean,
  p_active boolean,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_code text;
  v_currency text;
  v_notes text;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_code := upper(trim(coalesce(p_code, '')));
  v_currency := upper(trim(coalesce(p_currency, 'INR')));
  v_notes := left(public.cms_sanitize_plain_text(coalesce(p_notes, '')), 500);

  if v_code !~ '^[A-Z0-9][A-Z0-9_-]{1,31}$' then
    raise exception 'invalid_code' using errcode = '22023';
  end if;
  if char_length(v_currency) <> 3 then
    raise exception 'invalid_currency' using errcode = '22023';
  end if;

  if p_discount_type = 'percent' then
    if p_percent_off is null or p_percent_off <= 0 or p_percent_off > 100 then
      raise exception 'invalid_percent' using errcode = '22023';
    end if;
    if p_amount_off_paise is not null then
      raise exception 'invalid_discount_shape' using errcode = '22023';
    end if;
  elsif p_discount_type = 'fixed' then
    if p_amount_off_paise is null or p_amount_off_paise <= 0 then
      raise exception 'invalid_amount' using errcode = '22023';
    end if;
    if p_percent_off is not null then
      raise exception 'invalid_discount_shape' using errcode = '22023';
    end if;
  else
    raise exception 'invalid_discount_type' using errcode = '22023';
  end if;

  if p_max_redemptions is not null and p_max_redemptions <= 0 then
    raise exception 'invalid_max_redemptions' using errcode = '22023';
  end if;
  if p_starts_at is not null and p_ends_at is not null and p_starts_at >= p_ends_at then
    raise exception 'invalid_window' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.billing_coupons (
      code, discount_type, percent_off, amount_off_paise, currency,
      max_redemptions, starts_at, ends_at, allow_stacking, active, notes,
      created_by, updated_by
    ) values (
      v_code, p_discount_type,
      case when p_discount_type = 'percent' then p_percent_off else null end,
      case when p_discount_type = 'fixed' then p_amount_off_paise else null end,
      v_currency, p_max_redemptions, p_starts_at, p_ends_at,
      coalesce(p_allow_stacking, false), coalesce(p_active, true), v_notes,
      auth.uid(), auth.uid()
    )
    returning id into v_id;
  else
    update public.billing_coupons
      set code = v_code,
          discount_type = p_discount_type,
          percent_off = case when p_discount_type = 'percent' then p_percent_off else null end,
          amount_off_paise = case when p_discount_type = 'fixed' then p_amount_off_paise else null end,
          currency = v_currency,
          max_redemptions = p_max_redemptions,
          starts_at = p_starts_at,
          ends_at = p_ends_at,
          allow_stacking = coalesce(p_allow_stacking, false),
          active = coalesce(p_active, true),
          notes = v_notes,
          updated_by = auth.uid()
    where id = p_id
    returning id into v_id;

    if v_id is null then
      raise exception 'coupon_not_found' using errcode = 'P0002';
    end if;
  end if;

  perform public.admin_write_audit(
    case when p_id is null then 'coupon.create' else 'coupon.update' end,
    'billing_coupon',
    v_id,
    null,
    jsonb_build_object('code', v_code, 'discount_type', p_discount_type::text, 'active', coalesce(p_active, true)),
    'success'
  );

  return v_id;
end;
$$;

revoke all on function public.admin_upsert_coupon(
  uuid, text, public.coupon_discount_type, numeric, integer, text, integer,
  timestamptz, timestamptz, boolean, boolean, text
) from public;
grant execute on function public.admin_upsert_coupon(
  uuid, text, public.coupon_discount_type, numeric, integer, text, integer,
  timestamptz, timestamptz, boolean, boolean, text
) to authenticated;

create or replace function public.redeem_coupon(
  p_code text,
  p_organization_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coupon public.billing_coupons%rowtype;
  v_code text;
  v_redemption_id uuid;
  v_active_other integer;
  v_now timestamptz := timezone('utc', now());
begin
  if auth.uid() is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if not (
    public.is_platform_admin()
    or public.is_org_member(p_organization_id)
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_code := upper(trim(coalesce(p_code, '')));

  select * into v_coupon
  from public.billing_coupons
  where upper(code) = v_code
  for update;

  if v_coupon.id is null then
    raise exception 'coupon_not_found' using errcode = 'P0002';
  end if;
  if not v_coupon.active then
    raise exception 'coupon_inactive' using errcode = '22023';
  end if;
  if v_coupon.starts_at is not null and v_now < v_coupon.starts_at then
    raise exception 'coupon_not_started' using errcode = '22023';
  end if;
  if v_coupon.ends_at is not null and v_now > v_coupon.ends_at then
    raise exception 'coupon_expired' using errcode = '22023';
  end if;
  if v_coupon.max_redemptions is not null
     and v_coupon.redemption_count >= v_coupon.max_redemptions then
    raise exception 'coupon_exhausted' using errcode = '22023';
  end if;

  if not v_coupon.allow_stacking then
    select count(*)::integer into v_active_other
    from public.billing_coupon_redemptions r
    join public.billing_coupons c on c.id = r.coupon_id
    where r.organization_id = p_organization_id
      and c.active = true
      and c.id <> v_coupon.id
      and (c.ends_at is null or c.ends_at > v_now);

    if v_active_other > 0 then
      raise exception 'coupon_stacking_denied' using errcode = '22023';
    end if;
  end if;

  insert into public.billing_coupon_redemptions (
    coupon_id, organization_id, redeemed_by
  ) values (
    v_coupon.id, p_organization_id, auth.uid()
  )
  returning id into v_redemption_id;

  update public.billing_coupons
    set redemption_count = redemption_count + 1,
        updated_by = auth.uid()
  where id = v_coupon.id;

  if public.is_platform_admin() then
    perform public.admin_write_audit(
      'coupon.redeem',
      'billing_coupon',
      v_coupon.id,
      p_organization_id,
      jsonb_build_object('redemption_id', v_redemption_id, 'code', v_code),
      'success'
    );
  end if;

  return v_redemption_id;
exception
  when unique_violation then
    raise exception 'coupon_already_redeemed' using errcode = '22023';
end;
$$;

revoke all on function public.redeem_coupon(text, uuid) from public;
grant execute on function public.redeem_coupon(text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Platform expenses (ops ledger; not public; P&L still financeLive-gated)
-- ---------------------------------------------------------------------------

create type public.expense_kind as enum ('actual', 'estimated');

create table if not exists public.platform_expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text not null,
  amount_paise integer not null,
  currency text not null default 'INR',
  incurred_on date not null,
  kind public.expense_kind not null default 'actual',
  reference text not null default '',
  voided_at timestamptz,
  void_reason text,
  created_by uuid not null references auth.users (id) on delete restrict,
  updated_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint platform_expenses_category_len check (char_length(category) between 1 and 80),
  constraint platform_expenses_description_len check (char_length(description) between 1 and 500),
  constraint platform_expenses_amount_pos check (amount_paise > 0),
  constraint platform_expenses_currency_len check (char_length(currency) = 3),
  constraint platform_expenses_reference_len check (char_length(reference) <= 200),
  constraint platform_expenses_void_reason_len check (
    void_reason is null or char_length(void_reason) between 1 and 500
  )
);

create index if not exists platform_expenses_incurred_idx
  on public.platform_expenses (incurred_on desc, created_at desc);

create index if not exists platform_expenses_active_idx
  on public.platform_expenses (kind, incurred_on desc)
  where voided_at is null;

create trigger platform_expenses_set_updated_at
  before update on public.platform_expenses
  for each row
  execute function public.set_updated_at();

alter table public.platform_expenses enable row level security;
alter table public.platform_expenses force row level security;

create policy platform_expenses_select_admin
  on public.platform_expenses
  for select
  to authenticated
  using (public.is_platform_admin());

create policy platform_expenses_deny_insert
  on public.platform_expenses
  for insert
  to authenticated
  with check (false);

create policy platform_expenses_deny_update
  on public.platform_expenses
  for update
  to authenticated
  using (false);

create policy platform_expenses_deny_delete
  on public.platform_expenses
  for delete
  to authenticated
  using (false);

create or replace function public.admin_create_expense(
  p_category text,
  p_description text,
  p_amount_paise integer,
  p_currency text,
  p_incurred_on date,
  p_kind public.expense_kind,
  p_reference text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_category text;
  v_description text;
  v_currency text;
  v_reference text;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_category := left(public.cms_sanitize_plain_text(p_category), 80);
  v_description := left(public.cms_sanitize_plain_text(p_description), 500);
  v_currency := upper(trim(coalesce(p_currency, 'INR')));
  v_reference := left(public.cms_sanitize_plain_text(coalesce(p_reference, '')), 200);

  if char_length(v_category) < 1 then
    raise exception 'invalid_category' using errcode = '22023';
  end if;
  if char_length(v_description) < 1 then
    raise exception 'invalid_description' using errcode = '22023';
  end if;
  if p_amount_paise is null or p_amount_paise <= 0 then
    raise exception 'invalid_amount' using errcode = '22023';
  end if;
  if char_length(v_currency) <> 3 then
    raise exception 'invalid_currency' using errcode = '22023';
  end if;
  if p_incurred_on is null then
    raise exception 'invalid_date' using errcode = '22023';
  end if;
  if p_kind not in ('actual'::public.expense_kind, 'estimated'::public.expense_kind) then
    raise exception 'invalid_kind' using errcode = '22023';
  end if;

  insert into public.platform_expenses (
    category, description, amount_paise, currency, incurred_on, kind, reference,
    created_by, updated_by
  ) values (
    v_category, v_description, p_amount_paise, v_currency, p_incurred_on, p_kind, v_reference,
    auth.uid(), auth.uid()
  )
  returning id into v_id;

  perform public.admin_write_audit(
    'expense.create',
    'platform_expense',
    v_id,
    null,
    jsonb_build_object(
      'category', v_category,
      'amount_paise', p_amount_paise,
      'kind', p_kind::text,
      'currency', v_currency
    ),
    'success'
  );

  return v_id;
end;
$$;

revoke all on function public.admin_create_expense(
  text, text, integer, text, date, public.expense_kind, text
) from public;
grant execute on function public.admin_create_expense(
  text, text, integer, text, date, public.expense_kind, text
) to authenticated;

create or replace function public.admin_void_expense(
  p_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reason text;
  v_voided timestamptz;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  v_reason := left(public.cms_sanitize_plain_text(p_reason), 500);
  if char_length(v_reason) < 1 then
    raise exception 'void_reason_required' using errcode = '22023';
  end if;

  select voided_at into v_voided
  from public.platform_expenses
  where id = p_id;

  if not found then
    raise exception 'expense_not_found' using errcode = 'P0002';
  end if;
  if v_voided is not null then
    raise exception 'already_voided' using errcode = '22023';
  end if;

  update public.platform_expenses
    set voided_at = timezone('utc', now()),
        void_reason = v_reason,
        updated_by = auth.uid()
  where id = p_id;

  perform public.admin_write_audit(
    'expense.void',
    'platform_expense',
    p_id,
    null,
    jsonb_build_object('has_reason', true),
    'success'
  );
end;
$$;

revoke all on function public.admin_void_expense(uuid, text) from public;
grant execute on function public.admin_void_expense(uuid, text) to authenticated;
