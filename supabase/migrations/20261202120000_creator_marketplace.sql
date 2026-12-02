-- Growexa SCRUM-17 / T-180: Creator Marketplace schema scaffolding
-- Profiles, categories, services, applications, shortlists, media kits,
-- verification, earnings ledger, reviews. Live marketplace stays gated
-- (platform_feature_flags.marketplace_live + app flags). No seed listings/GMV.

-- ---------------------------------------------------------------------------
-- Enums / status domains
-- ---------------------------------------------------------------------------

create type public.marketplace_profile_status as enum (
  'draft',
  'pending_review',
  'published',
  'rejected',
  'suspended'
);

create type public.marketplace_visibility as enum (
  'private',
  'org',
  'directory',
  'public'
);

create type public.marketplace_service_status as enum (
  'draft',
  'published',
  'archived'
);

create type public.marketplace_application_status as enum (
  'submitted',
  'withdrawn',
  'accepted',
  'rejected'
);

create type public.marketplace_verification_status as enum (
  'submitted',
  'in_review',
  'approved',
  'rejected'
);

create type public.marketplace_earnings_status as enum (
  'pending',
  'settled',
  'failed',
  'canceled'
);

create type public.marketplace_review_status as enum (
  'pending',
  'published',
  'rejected',
  'reported'
);

create type public.marketplace_metric_source as enum (
  'self_reported',
  'verified_provider',
  'admin'
);

-- ---------------------------------------------------------------------------
-- Categories (global catalog; admin-managed later)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  parent_id uuid references public.marketplace_categories (id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_categories_slug_fmt check (slug ~ '^[a-z0-9-]{2,64}$'),
  constraint marketplace_categories_name_len check (char_length(name) between 1 and 120)
);

create unique index if not exists marketplace_categories_slug_uidx
  on public.marketplace_categories (slug);

-- ---------------------------------------------------------------------------
-- Creator marketplace profiles (tenant-owned; public fields vs private contact)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_creator_profiles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  headline text,
  bio text,
  niche text,
  region text,
  language_codes text[] not null default '{}',
  category_id uuid references public.marketplace_categories (id) on delete set null,
  platforms text[] not null default '{}',
  portfolio_urls text[] not null default '{}',
  -- Private contact — never select in directory queries
  private_email text,
  private_phone text,
  visibility public.marketplace_visibility not null default 'private',
  status public.marketplace_profile_status not null default 'draft',
  directory_opt_in boolean not null default false,
  rejection_reason text,
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_profile_display_len check (char_length(display_name) between 1 and 160),
  constraint marketplace_profile_headline_len check (
    headline is null or char_length(headline) between 1 and 200
  ),
  constraint marketplace_profile_bio_len check (
    bio is null or char_length(bio) between 1 and 4000
  ),
  constraint marketplace_profile_niche_len check (
    niche is null or char_length(niche) between 1 and 120
  ),
  constraint marketplace_profile_region_len check (
    region is null or char_length(region) between 1 and 120
  ),
  constraint marketplace_profile_directory_rules check (
    (directory_opt_in = false)
    or (
      directory_opt_in = true
      and visibility in ('directory', 'public')
      and status = 'published'
    )
  )
);

create unique index if not exists marketplace_creator_profiles_org_owner_uidx
  on public.marketplace_creator_profiles (organization_id, owner_user_id);

create index if not exists marketplace_creator_profiles_directory_idx
  on public.marketplace_creator_profiles (status, visibility, directory_opt_in, region, category_id)
  where directory_opt_in = true and status = 'published';

create index if not exists marketplace_creator_profiles_org_idx
  on public.marketplace_creator_profiles (organization_id);

create trigger marketplace_creator_profiles_set_updated_at
  before update on public.marketplace_creator_profiles
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Verified / self-reported metrics (null ≠ zero)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_creator_metrics (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  platform text not null,
  metric_key text not null,
  -- Nullable: missing metrics must stay null (distinct from zero)
  metric_value bigint,
  source public.marketplace_metric_source not null default 'self_reported',
  measured_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_metrics_platform_len check (char_length(platform) between 1 and 40),
  constraint marketplace_metrics_key_len check (char_length(metric_key) between 1 and 64),
  constraint marketplace_metrics_nonneg check (metric_value is null or metric_value >= 0)
);

create unique index if not exists marketplace_creator_metrics_profile_platform_key_uidx
  on public.marketplace_creator_metrics (profile_id, platform, metric_key);

create index if not exists marketplace_creator_metrics_org_idx
  on public.marketplace_creator_metrics (organization_id);

-- ---------------------------------------------------------------------------
-- Service listings (minor-unit prices; draft/publish)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_services (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  description text,
  deliverables text[] not null default '{}',
  price_minor integer not null,
  currency text not null default 'INR',
  availability_note text,
  status public.marketplace_service_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_services_title_len check (char_length(title) between 1 and 160),
  constraint marketplace_services_price_pos check (price_minor > 0),
  constraint marketplace_services_currency_inr check (currency = 'INR')
);

create index if not exists marketplace_services_org_status_idx
  on public.marketplace_services (organization_id, status);

create index if not exists marketplace_services_profile_idx
  on public.marketplace_services (profile_id, status);

create trigger marketplace_services_set_updated_at
  before update on public.marketplace_services
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Campaign applications (campaign FK soft until campaigns mature)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_campaign_applications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  pitch text,
  proposed_price_minor integer,
  currency text not null default 'INR',
  status public.marketplace_application_status not null default 'submitted',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_apps_pitch_len check (pitch is null or char_length(pitch) between 1 and 4000),
  constraint marketplace_apps_price_pos check (
    proposed_price_minor is null or proposed_price_minor > 0
  ),
  constraint marketplace_apps_currency_inr check (currency = 'INR')
);

create unique index if not exists marketplace_campaign_applications_unique_uidx
  on public.marketplace_campaign_applications (profile_id, campaign_id);

create index if not exists marketplace_campaign_applications_org_idx
  on public.marketplace_campaign_applications (organization_id, status);

create trigger marketplace_campaign_applications_set_updated_at
  before update on public.marketplace_campaign_applications
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Brand shortlist (tenant-scoped)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_brand_shortlist (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  creator_profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_shortlist_note_len check (note is null or char_length(note) between 1 and 500)
);

create unique index if not exists marketplace_brand_shortlist_unique_uidx
  on public.marketplace_brand_shortlist (organization_id, creator_profile_id);

create index if not exists marketplace_brand_shortlist_org_idx
  on public.marketplace_brand_shortlist (organization_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Media kit share links (revocable)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_media_kit_shares (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  token_hash text not null,
  label text,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_media_kit_token_len check (char_length(token_hash) = 64),
  constraint marketplace_media_kit_label_len check (label is null or char_length(label) between 1 and 120)
);

create unique index if not exists marketplace_media_kit_shares_token_uidx
  on public.marketplace_media_kit_shares (token_hash);

create index if not exists marketplace_media_kit_shares_profile_idx
  on public.marketplace_media_kit_shares (profile_id, revoked_at);

-- ---------------------------------------------------------------------------
-- Verification queue (private evidence paths — not publicly readable)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_verification_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  submitted_by uuid not null references auth.users (id) on delete cascade,
  evidence_storage_path text not null,
  status public.marketplace_verification_status not null default 'submitted',
  rejection_reason text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_verification_path_len check (
    char_length(evidence_storage_path) between 8 and 512
  ),
  constraint marketplace_verification_reject_reason check (
    status <> 'rejected'
    or (rejection_reason is not null and char_length(rejection_reason) between 1 and 1000)
  )
);

create index if not exists marketplace_verification_status_idx
  on public.marketplace_verification_requests (status, created_at desc);

create index if not exists marketplace_verification_org_idx
  on public.marketplace_verification_requests (organization_id);

create trigger marketplace_verification_requests_set_updated_at
  before update on public.marketplace_verification_requests
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Earnings ledger (empty by design until approved settlement provider)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_earnings_ledger (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  campaign_id uuid references public.campaigns (id) on delete set null,
  amount_minor integer not null,
  fee_minor integer not null default 0,
  currency text not null default 'INR',
  status public.marketplace_earnings_status not null default 'pending',
  provider_ref text,
  settled_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_earnings_amount_nonneg check (amount_minor >= 0),
  constraint marketplace_earnings_fee_nonneg check (fee_minor >= 0),
  constraint marketplace_earnings_currency_inr check (currency = 'INR'),
  constraint marketplace_earnings_provider_len check (
    provider_ref is null or char_length(provider_ref) between 1 and 120
  )
);

create index if not exists marketplace_earnings_org_status_idx
  on public.marketplace_earnings_ledger (organization_id, status, created_at desc);

-- ---------------------------------------------------------------------------
-- Reviews (one per eligible campaign transaction; moderated)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_reviews (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  profile_id uuid not null references public.marketplace_creator_profiles (id) on delete cascade,
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  reviewer_user_id uuid not null references auth.users (id) on delete cascade,
  rating smallint not null,
  body text,
  status public.marketplace_review_status not null default 'pending',
  abuse_report_reason text,
  moderated_by uuid references auth.users (id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  constraint marketplace_reviews_rating_range check (rating between 1 and 5),
  constraint marketplace_reviews_body_len check (body is null or char_length(body) between 1 and 2000)
);

create unique index if not exists marketplace_reviews_one_per_campaign_uidx
  on public.marketplace_reviews (campaign_id, reviewer_user_id, profile_id);

create index if not exists marketplace_reviews_profile_status_idx
  on public.marketplace_reviews (profile_id, status);

-- ---------------------------------------------------------------------------
-- RLS — deny by default; tenant ownership; private fields never public
-- ---------------------------------------------------------------------------

alter table public.marketplace_categories enable row level security;
alter table public.marketplace_categories force row level security;

create policy marketplace_categories_select_auth
  on public.marketplace_categories
  for select
  to authenticated
  using (active = true or public.is_platform_admin());

create policy marketplace_categories_write_admin
  on public.marketplace_categories
  for all
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

alter table public.marketplace_creator_profiles enable row level security;
alter table public.marketplace_creator_profiles force row level security;

-- Owners / org members see full row (incl. private contact)
create policy marketplace_profiles_select_member
  on public.marketplace_creator_profiles
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
    or (
      directory_opt_in = true
      and status = 'published'
      and visibility in ('directory', 'public')
    )
  );

create policy marketplace_profiles_insert_owner
  on public.marketplace_creator_profiles
  for insert
  to authenticated
  with check (
    public.is_org_member(organization_id)
    and owner_user_id = auth.uid()
  );

create policy marketplace_profiles_update_owner
  on public.marketplace_creator_profiles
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

create policy marketplace_profiles_delete_owner_admin
  on public.marketplace_creator_profiles
  for delete
  to authenticated
  using (
    owner_user_id = auth.uid()
    or public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

alter table public.marketplace_creator_metrics enable row level security;
alter table public.marketplace_creator_metrics force row level security;

create policy marketplace_metrics_select
  on public.marketplace_creator_metrics
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
    or exists (
      select 1
      from public.marketplace_creator_profiles p
      where p.id = profile_id
        and p.directory_opt_in = true
        and p.status = 'published'
        and p.visibility in ('directory', 'public')
        and source in ('verified_provider', 'admin')
    )
  );

create policy marketplace_metrics_write_member
  on public.marketplace_creator_metrics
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

alter table public.marketplace_services enable row level security;
alter table public.marketplace_services force row level security;

create policy marketplace_services_select
  on public.marketplace_services
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
    or (
      status = 'published'
      and exists (
        select 1
        from public.marketplace_creator_profiles p
        where p.id = profile_id
          and p.directory_opt_in = true
          and p.status = 'published'
      )
    )
  );

create policy marketplace_services_write_member
  on public.marketplace_services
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

alter table public.marketplace_campaign_applications enable row level security;
alter table public.marketplace_campaign_applications force row level security;

create policy marketplace_apps_select_member
  on public.marketplace_campaign_applications
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
    or exists (
      select 1
      from public.campaigns c
      where c.id = campaign_id
        and public.is_org_member(c.organization_id)
    )
  );

create policy marketplace_apps_insert_member
  on public.marketplace_campaign_applications
  for insert
  to authenticated
  with check (public.is_org_member(organization_id));

create policy marketplace_apps_update_member
  on public.marketplace_campaign_applications
  for update
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  )
  with check (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

alter table public.marketplace_brand_shortlist enable row level security;
alter table public.marketplace_brand_shortlist force row level security;

create policy marketplace_shortlist_member
  on public.marketplace_brand_shortlist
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

alter table public.marketplace_media_kit_shares enable row level security;
alter table public.marketplace_media_kit_shares force row level security;

create policy marketplace_media_kit_member
  on public.marketplace_media_kit_shares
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

alter table public.marketplace_verification_requests enable row level security;
alter table public.marketplace_verification_requests force row level security;

-- Evidence path private: org members + platform admins only (no directory leak)
create policy marketplace_verification_select
  on public.marketplace_verification_requests
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

create policy marketplace_verification_insert_member
  on public.marketplace_verification_requests
  for insert
  to authenticated
  with check (
    public.is_org_member(organization_id)
    and submitted_by = auth.uid()
  );

create policy marketplace_verification_update_admin
  on public.marketplace_verification_requests
  for update
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

alter table public.marketplace_earnings_ledger enable row level security;
alter table public.marketplace_earnings_ledger force row level security;

create policy marketplace_earnings_select_member
  on public.marketplace_earnings_ledger
  for select
  to authenticated
  using (
    public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

-- Writes via service role / admin only — no authenticated insert of invented balances
create policy marketplace_earnings_deny_write
  on public.marketplace_earnings_ledger
  for insert
  to authenticated
  with check (public.is_platform_admin());

create policy marketplace_earnings_update_admin
  on public.marketplace_earnings_ledger
  for update
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

alter table public.marketplace_reviews enable row level security;
alter table public.marketplace_reviews force row level security;

create policy marketplace_reviews_select
  on public.marketplace_reviews
  for select
  to authenticated
  using (
    status = 'published'
    or public.is_org_member(organization_id)
    or public.is_platform_admin()
  );

create policy marketplace_reviews_insert_member
  on public.marketplace_reviews
  for insert
  to authenticated
  with check (
    public.is_org_member(organization_id)
    and reviewer_user_id = auth.uid()
  );

create policy marketplace_reviews_moderate_admin
  on public.marketplace_reviews
  for update
  to authenticated
  using (
    public.is_platform_admin()
    or reviewer_user_id = auth.uid()
  )
  with check (
    public.is_platform_admin()
    or reviewer_user_id = auth.uid()
  );

-- Ensure marketplace_live flag row exists (already seeded false in admin migration)
insert into public.platform_feature_flags (key, enabled, description)
values (
  'marketplace_live',
  false,
  'Marketplace creator/media live actions'
)
on conflict (key) do nothing;
