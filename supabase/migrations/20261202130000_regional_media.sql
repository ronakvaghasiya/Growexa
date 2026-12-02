-- Growexa SCRUM-18 / T-192+: Regional Media Marketplace schema scaffolding
-- Media pages, ownership verification, Gujarat regions, categories, services,
-- campaign selection/quotes/bookings, publication proof, reports, authorized import.
-- Live marketplace stays gated (platform_feature_flags.regional_media_live + app flags).
-- No seed listings, GMV, or scraped directory rows.

-- ---------------------------------------------------------------------------
-- Enums / status domains
-- ---------------------------------------------------------------------------

create type public.regional_media_page_status as enum (
  'draft',
  'pending_review',
  'published',
  'rejected',
  'suspended',
  'unpublished'
);

create type public.regional_media_visibility as enum (
  'private',
  'org',
  'directory',
  'public'
);

create type public.regional_media_category as enum (
  'news',
  'city',
  'meme',
  'event',
  'entertainment',
  'other'
);

create type public.regional_media_service_status as enum (
  'draft',
  'published',
  'archived'
);

create type public.regional_media_verification_status as enum (
  'submitted',
  'in_review',
  'approved',
  'rejected',
  'revoked'
);

create type public.regional_media_selection_status as enum (
  'draft',
  'quoted',
  'expired',
  'converted',
  'canceled'
);

create type public.regional_media_booking_status as enum (
  'pending_owner',
  'accepted',
  'rejected',
  'canceled',
  'completed'
);

create type public.regional_media_proof_status as enum (
  'submitted',
  'accepted',
  'rejected'
);

create type public.regional_media_metric_source as enum (
  'self_reported',
  'verified_provider',
  'admin'
);

create type public.regional_media_import_status as enum (
  'preview',
  'accepted',
  'rejected',
  'applied'
);

-- ---------------------------------------------------------------------------
-- Gujarat city / region taxonomy (canonical IDs; admin-extensible later)
-- ---------------------------------------------------------------------------

create table if not exists public.regional_media_regions (
  id text primary key,
  name text not null,
  parent_id text references public.regional_media_regions (id) on delete set null,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_regions_id_fmt check (id ~ '^[a-z0-9-]{2,64}$'),
  constraint regional_media_regions_name_len check (char_length(name) between 1 and 120)
);

create index if not exists regional_media_regions_parent_idx
  on public.regional_media_regions (parent_id, sort_order);

-- Seed Gujarat state + major cities (canonical IDs only — not media pages)
insert into public.regional_media_regions (id, name, parent_id, sort_order) values
  ('in-gj', 'Gujarat', null, 0),
  ('in-gj-ahmedabad', 'Ahmedabad', 'in-gj', 10),
  ('in-gj-surat', 'Surat', 'in-gj', 20),
  ('in-gj-vadodara', 'Vadodara', 'in-gj', 30),
  ('in-gj-rajkot', 'Rajkot', 'in-gj', 40),
  ('in-gj-bhavnagar', 'Bhavnagar', 'in-gj', 50),
  ('in-gj-jamnagar', 'Jamnagar', 'in-gj', 60),
  ('in-gj-gandhinagar', 'Gandhinagar', 'in-gj', 70),
  ('in-gj-junagadh', 'Junagadh', 'in-gj', 80),
  ('in-gj-anand', 'Anand', 'in-gj', 90),
  ('in-gj-mehsana', 'Mehsana', 'in-gj', 100),
  ('in-gj-morbi', 'Morbi', 'in-gj', 110),
  ('in-gj-nadiad', 'Nadiad', 'in-gj', 120),
  ('in-gj-bharuch', 'Bharuch', 'in-gj', 130),
  ('in-gj-navsari', 'Navsari', 'in-gj', 140),
  ('in-gj-surendranagar', 'Surendranagar', 'in-gj', 150),
  ('in-gj-valsad', 'Valsad', 'in-gj', 160),
  ('in-gj-vapi', 'Vapi', 'in-gj', 170),
  ('in-gj-porbandar', 'Porbandar', 'in-gj', 180),
  ('in-gj-godhra', 'Godhra', 'in-gj', 190),
  ('in-gj-patan', 'Patan', 'in-gj', 200),
  ('in-gj-palanpur', 'Palanpur', 'in-gj', 210),
  ('in-gj-other', 'Other Gujarat', 'in-gj', 900)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Media pages (tenant-owned; unique platform handles; public vs private fields)
-- ---------------------------------------------------------------------------

create table if not exists public.regional_media_pages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  headline text,
  bio text,
  -- Platform handle uniqueness (lowercase normalized)
  platform text not null,
  handle text not null,
  page_url text,
  category public.regional_media_category not null default 'other',
  -- Private contact — never select in directory queries
  private_email text,
  private_phone text,
  visibility public.regional_media_visibility not null default 'private',
  status public.regional_media_page_status not null default 'draft',
  directory_opt_in boolean not null default false,
  ownership_verified boolean not null default false,
  rejection_reason text,
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_pages_display_len check (char_length(display_name) between 1 and 160),
  constraint regional_media_pages_headline_len check (
    headline is null or char_length(headline) between 1 and 200
  ),
  constraint regional_media_pages_bio_len check (
    bio is null or char_length(bio) between 1 and 4000
  ),
  constraint regional_media_pages_platform_len check (char_length(platform) between 1 and 40),
  constraint regional_media_pages_handle_fmt check (handle ~ '^[a-z0-9._-]{2,64}$'),
  constraint regional_media_pages_url_https check (
    page_url is null or page_url ~ '^https://'
  ),
  constraint regional_media_pages_directory_rules check (
    (directory_opt_in = false)
    or (
      directory_opt_in = true
      and visibility in ('directory', 'public')
      and status = 'published'
      and ownership_verified = true
    )
  )
);

create unique index if not exists regional_media_pages_platform_handle_uidx
  on public.regional_media_pages (platform, handle);

create index if not exists regional_media_pages_directory_idx
  on public.regional_media_pages (status, visibility, directory_opt_in, category)
  where directory_opt_in = true and status = 'published';

create index if not exists regional_media_pages_org_idx
  on public.regional_media_pages (organization_id);

create trigger regional_media_pages_set_updated_at
  before update on public.regional_media_pages
  for each row
  execute function public.set_updated_at();

-- Multi-region membership (canonical region IDs)
create table if not exists public.regional_media_page_regions (
  page_id uuid not null references public.regional_media_pages (id) on delete cascade,
  region_id text not null references public.regional_media_regions (id) on delete restrict,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (page_id, region_id)
);

create index if not exists regional_media_page_regions_region_idx
  on public.regional_media_page_regions (region_id, page_id);

create index if not exists regional_media_page_regions_org_idx
  on public.regional_media_page_regions (organization_id);

-- ---------------------------------------------------------------------------
-- Ownership verification (private evidence; audited reject/revoke)
-- ---------------------------------------------------------------------------

create table if not exists public.regional_media_verification_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  page_id uuid not null references public.regional_media_pages (id) on delete cascade,
  submitted_by uuid not null references auth.users (id) on delete cascade,
  evidence_storage_path text not null,
  status public.regional_media_verification_status not null default 'submitted',
  rejection_reason text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_verification_path_len check (
    char_length(evidence_storage_path) between 8 and 512
  ),
  constraint regional_media_verification_reject_reason check (
    status not in ('rejected', 'revoked')
    or (rejection_reason is not null and char_length(rejection_reason) between 1 and 1000)
  )
);

create index if not exists regional_media_verification_status_idx
  on public.regional_media_verification_requests (status, created_at desc);

create index if not exists regional_media_verification_org_idx
  on public.regional_media_verification_requests (organization_id);

create trigger regional_media_verification_requests_set_updated_at
  before update on public.regional_media_verification_requests
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Services / pricing (INR minor units; versioned offers)
-- ---------------------------------------------------------------------------

create table if not exists public.regional_media_services (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.regional_media_pages (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  description text,
  deliverables text[] not null default '{}',
  price_minor integer not null,
  currency text not null default 'INR',
  version integer not null default 1,
  supersedes_id uuid references public.regional_media_services (id) on delete set null,
  availability_note text,
  status public.regional_media_service_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_services_title_len check (char_length(title) between 1 and 160),
  constraint regional_media_services_price_pos check (price_minor > 0),
  constraint regional_media_services_currency_inr check (currency = 'INR'),
  constraint regional_media_services_version_pos check (version >= 1)
);

create index if not exists regional_media_services_org_status_idx
  on public.regional_media_services (organization_id, status);

create index if not exists regional_media_services_page_idx
  on public.regional_media_services (page_id, status, version desc);

create trigger regional_media_services_set_updated_at
  before update on public.regional_media_services
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Bulk campaign selection drafts + quotes
-- ---------------------------------------------------------------------------

create table if not exists public.regional_media_campaign_selections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  campaign_id uuid references public.campaigns (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  status public.regional_media_selection_status not null default 'draft',
  quote_expires_at timestamptz,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_selection_notes_len check (
    notes is null or char_length(notes) between 1 and 2000
  )
);

create index if not exists regional_media_selections_org_idx
  on public.regional_media_campaign_selections (organization_id, status, created_at desc);

create trigger regional_media_campaign_selections_set_updated_at
  before update on public.regional_media_campaign_selections
  for each row
  execute function public.set_updated_at();

create table if not exists public.regional_media_selection_items (
  id uuid primary key default gen_random_uuid(),
  selection_id uuid not null references public.regional_media_campaign_selections (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  page_id uuid not null references public.regional_media_pages (id) on delete cascade,
  service_id uuid references public.regional_media_services (id) on delete set null,
  -- Snapshot at selection time (server recomputes quotes from these)
  unit_price_minor integer not null,
  currency text not null default 'INR',
  unavailable boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_selection_items_price_pos check (unit_price_minor > 0),
  constraint regional_media_selection_items_currency_inr check (currency = 'INR')
);

create unique index if not exists regional_media_selection_items_unique_uidx
  on public.regional_media_selection_items (selection_id, page_id);

create index if not exists regional_media_selection_items_org_idx
  on public.regional_media_selection_items (organization_id);

-- Quotes (server-authoritative minor units; fee breakdown; GST gate honest)
create table if not exists public.regional_media_quotes (
  id uuid primary key default gen_random_uuid(),
  selection_id uuid not null references public.regional_media_campaign_selections (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subtotal_minor integer not null,
  platform_fee_minor integer not null default 0,
  gst_minor integer not null default 0,
  gst_applicable boolean not null default false,
  gst_note text not null default 'GST not calculated — pending CA review (B-GST-2)',
  total_minor integer not null,
  currency text not null default 'INR',
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_quotes_amounts_nonneg check (
    subtotal_minor >= 0
    and platform_fee_minor >= 0
    and gst_minor >= 0
    and total_minor >= 0
  ),
  constraint regional_media_quotes_currency_inr check (currency = 'INR')
);

create index if not exists regional_media_quotes_org_idx
  on public.regional_media_quotes (organization_id, expires_at);

create index if not exists regional_media_quotes_selection_idx
  on public.regional_media_quotes (selection_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Bookings (from quotes; owner accept; idempotent; price snapshot; no pay before provider)
-- ---------------------------------------------------------------------------

create table if not exists public.regional_media_bookings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  quote_id uuid not null references public.regional_media_quotes (id) on delete restrict,
  page_id uuid not null references public.regional_media_pages (id) on delete cascade,
  owner_organization_id uuid not null references public.organizations (id) on delete cascade,
  -- Idempotency key (client-supplied or derived)
  idempotency_key text not null,
  -- Price snapshot at booking
  price_minor integer not null,
  currency text not null default 'INR',
  status public.regional_media_booking_status not null default 'pending_owner',
  payment_allowed boolean not null default false,
  accepted_at timestamptz,
  rejected_at timestamptz,
  rejection_reason text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_bookings_price_pos check (price_minor > 0),
  constraint regional_media_bookings_currency_inr check (currency = 'INR'),
  constraint regional_media_bookings_idem_len check (char_length(idempotency_key) between 8 and 128),
  constraint regional_media_bookings_payment_gate check (
    payment_allowed = false
    or status in ('accepted', 'completed')
  )
);

create unique index if not exists regional_media_bookings_idem_uidx
  on public.regional_media_bookings (organization_id, idempotency_key);

create index if not exists regional_media_bookings_org_idx
  on public.regional_media_bookings (organization_id, status, created_at desc);

create index if not exists regional_media_bookings_owner_idx
  on public.regional_media_bookings (owner_organization_id, status);

create trigger regional_media_bookings_set_updated_at
  before update on public.regional_media_bookings
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Publication proof (private evidence; validated links; audit)
-- ---------------------------------------------------------------------------

create table if not exists public.regional_media_publication_proofs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  booking_id uuid not null references public.regional_media_bookings (id) on delete cascade,
  page_id uuid not null references public.regional_media_pages (id) on delete cascade,
  submitted_by uuid not null references auth.users (id) on delete cascade,
  publication_url text not null,
  evidence_storage_path text,
  status public.regional_media_proof_status not null default 'submitted',
  rejection_reason text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_proof_url_https check (publication_url ~ '^https://'),
  constraint regional_media_proof_path_len check (
    evidence_storage_path is null
    or char_length(evidence_storage_path) between 8 and 512
  )
);

create index if not exists regional_media_proofs_booking_idx
  on public.regional_media_publication_proofs (booking_id, created_at desc);

create index if not exists regional_media_proofs_org_idx
  on public.regional_media_publication_proofs (organization_id);

create trigger regional_media_publication_proofs_set_updated_at
  before update on public.regional_media_publication_proofs
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Campaign reports (verified vs self-reported; no fabricated reach; tenant-scoped)
-- ---------------------------------------------------------------------------

create table if not exists public.regional_media_campaign_reports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  campaign_id uuid references public.campaigns (id) on delete set null,
  booking_id uuid references public.regional_media_bookings (id) on delete set null,
  page_id uuid references public.regional_media_pages (id) on delete set null,
  metric_key text not null,
  -- Nullable: missing ≠ zero
  metric_value bigint,
  source public.regional_media_metric_source not null default 'self_reported',
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_reports_key_len check (char_length(metric_key) between 1 and 64),
  constraint regional_media_reports_nonneg check (metric_value is null or metric_value >= 0),
  constraint regional_media_reports_notes_len check (
    notes is null or char_length(notes) between 1 and 2000
  )
);

create index if not exists regional_media_reports_org_idx
  on public.regional_media_campaign_reports (organization_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Authorized directory import (no scraping; source/date/permission; dedupe handles)
-- ---------------------------------------------------------------------------

create table if not exists public.regional_media_import_batches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  source_name text not null,
  source_date date not null,
  permission_note text not null,
  status public.regional_media_import_status not null default 'preview',
  error_summary text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_import_source_len check (char_length(source_name) between 1 and 200),
  constraint regional_media_import_permission_len check (
    char_length(permission_note) between 1 and 2000
  )
);

create index if not exists regional_media_import_batches_org_idx
  on public.regional_media_import_batches (organization_id, created_at desc);

create trigger regional_media_import_batches_set_updated_at
  before update on public.regional_media_import_batches
  for each row
  execute function public.set_updated_at();

create table if not exists public.regional_media_import_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.regional_media_import_batches (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  platform text not null,
  handle text not null,
  display_name text,
  page_url text,
  region_id text references public.regional_media_regions (id) on delete set null,
  category public.regional_media_category,
  row_error text,
  duplicate_of_page_id uuid references public.regional_media_pages (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint regional_media_import_rows_platform_len check (char_length(platform) between 1 and 40),
  constraint regional_media_import_rows_handle_fmt check (handle ~ '^[a-z0-9._-]{2,64}$')
);

create index if not exists regional_media_import_rows_batch_idx
  on public.regional_media_import_rows (batch_id);

create index if not exists regional_media_import_rows_handle_idx
  on public.regional_media_import_rows (platform, handle);

-- ---------------------------------------------------------------------------
-- RLS — deny by default; tenant ownership; private fields never public
-- ---------------------------------------------------------------------------

alter table public.regional_media_regions enable row level security;
alter table public.regional_media_regions force row level security;

create policy regional_media_regions_select_auth
  on public.regional_media_regions
  for select
  to authenticated
  using (active = true or public.is_platform_admin());

create policy regional_media_regions_write_admin
  on public.regional_media_regions
  for all
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

alter table public.regional_media_pages enable row level security;
alter table public.regional_media_pages force row level security;

create policy regional_media_pages_select
  on public.regional_media_pages
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
    or (
      directory_opt_in = true
      and status = 'published'
      and visibility in ('directory', 'public')
      and ownership_verified = true
    )
  );

create policy regional_media_pages_insert_owner
  on public.regional_media_pages
  for insert
  to authenticated
  with check (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );

create policy regional_media_pages_update_owner
  on public.regional_media_pages
  for update
  to authenticated
  using (
    owner_user_id = auth.uid()
    or public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    owner_user_id = auth.uid()
    or public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy regional_media_pages_delete_owner_admin
  on public.regional_media_pages
  for delete
  to authenticated
  using (
    owner_user_id = auth.uid()
    or public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

alter table public.regional_media_page_regions enable row level security;
alter table public.regional_media_page_regions force row level security;

create policy regional_media_page_regions_select
  on public.regional_media_page_regions
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
    or exists (
      select 1
      from public.regional_media_pages p
      where p.id = page_id
        and p.directory_opt_in = true
        and p.status = 'published'
        and p.visibility in ('directory', 'public')
    )
  );

create policy regional_media_page_regions_write_member
  on public.regional_media_page_regions
  for all
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

alter table public.regional_media_verification_requests enable row level security;
alter table public.regional_media_verification_requests force row level security;

-- Evidence path private: org members + platform admins only
create policy regional_media_verification_select
  on public.regional_media_verification_requests
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

create policy regional_media_verification_insert_member
  on public.regional_media_verification_requests
  for insert
  to authenticated
  with check (
    public.is_org_member(organization_id)
    and submitted_by = auth.uid()
  );

create policy regional_media_verification_update_admin
  on public.regional_media_verification_requests
  for update
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

alter table public.regional_media_services enable row level security;
alter table public.regional_media_services force row level security;

create policy regional_media_services_select
  on public.regional_media_services
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
    or (
      status = 'published'
      and exists (
        select 1
        from public.regional_media_pages p
        where p.id = page_id
          and p.directory_opt_in = true
          and p.status = 'published'
          and p.ownership_verified = true
      )
    )
  );

create policy regional_media_services_write_member
  on public.regional_media_services
  for all
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

alter table public.regional_media_campaign_selections enable row level security;
alter table public.regional_media_campaign_selections force row level security;

create policy regional_media_selections_member
  on public.regional_media_campaign_selections
  for all
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

alter table public.regional_media_selection_items enable row level security;
alter table public.regional_media_selection_items force row level security;

create policy regional_media_selection_items_member
  on public.regional_media_selection_items
  for all
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

alter table public.regional_media_quotes enable row level security;
alter table public.regional_media_quotes force row level security;

create policy regional_media_quotes_member
  on public.regional_media_quotes
  for all
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

alter table public.regional_media_bookings enable row level security;
alter table public.regional_media_bookings force row level security;

create policy regional_media_bookings_select
  on public.regional_media_bookings
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_org_member(owner_organization_id)
    or public.is_platform_admin()
  );

create policy regional_media_bookings_insert_buyer
  on public.regional_media_bookings
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

create policy regional_media_bookings_update_parties
  on public.regional_media_bookings
  for update
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_org_member(owner_organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.is_org_member(organization_id)
    or public.is_org_member(owner_organization_id)
    or public.is_platform_admin()
  );

alter table public.regional_media_publication_proofs enable row level security;
alter table public.regional_media_publication_proofs force row level security;

-- Evidence private: org members + admins only
create policy regional_media_proofs_select
  on public.regional_media_publication_proofs
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

create policy regional_media_proofs_insert_member
  on public.regional_media_publication_proofs
  for insert
  to authenticated
  with check (
    public.is_org_member(organization_id)
    and submitted_by = auth.uid()
  );

create policy regional_media_proofs_update_admin
  on public.regional_media_publication_proofs
  for update
  to authenticated
  using (
    public.is_platform_admin()
    or public.is_org_member(organization_id)
  )
  with check (
    public.is_platform_admin()
    or public.is_org_member(organization_id)
  );

alter table public.regional_media_campaign_reports enable row level security;
alter table public.regional_media_campaign_reports force row level security;

create policy regional_media_reports_member
  on public.regional_media_campaign_reports
  for all
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

alter table public.regional_media_import_batches enable row level security;
alter table public.regional_media_import_batches force row level security;

create policy regional_media_import_batches_admin
  on public.regional_media_import_batches
  for all
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

alter table public.regional_media_import_rows enable row level security;
alter table public.regional_media_import_rows force row level security;

create policy regional_media_import_rows_admin
  on public.regional_media_import_rows
  for all
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- Ensure regional_media_live flag row exists (fail-closed)
insert into public.platform_feature_flags (key, enabled, description)
values (
  'regional_media_live',
  false,
  'Regional media marketplace live actions'
)
on conflict (key) do nothing;
