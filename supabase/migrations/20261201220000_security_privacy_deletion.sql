-- SCRUM-267 / SCRUM-268: account deletion requests + versioned privacy preferences

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subject_user_id uuid not null references auth.users (id) on delete cascade,
  requested_by_user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'requested',
  request_hash text not null,
  legal_hold boolean not null default false,
  retention_exception text,
  provider_revocations text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  constraint account_deletion_status_check
    check (status in ('requested', 'queued', 'in_progress', 'completed', 'rejected', 'held')),
  constraint account_deletion_hash_len check (char_length(request_hash) between 16 and 128),
  constraint account_deletion_retention_len
    check (retention_exception is null or char_length(retention_exception) <= 160)
);

create unique index if not exists account_deletion_org_hash_uidx
  on public.account_deletion_requests (organization_id, request_hash);

create index if not exists account_deletion_org_subject_idx
  on public.account_deletion_requests (organization_id, subject_user_id);

alter table public.account_deletion_requests enable row level security;
alter table public.account_deletion_requests force row level security;

create policy account_deletion_select_member
  on public.account_deletion_requests for select to authenticated
  using (
    public.is_org_member(organization_id)
    and (
      subject_user_id = auth.uid()
      or public.current_org_role(organization_id) in ('owner', 'admin')
      or public.is_platform_admin()
    )
  );

create policy account_deletion_insert_self_or_admin
  on public.account_deletion_requests for insert to authenticated
  with check (
    public.is_org_member(organization_id)
    and requested_by_user_id = auth.uid()
    and (
      subject_user_id = auth.uid()
      or public.current_org_role(organization_id) in ('owner', 'admin')
      or public.is_platform_admin()
    )
  );

create policy account_deletion_update_admin
  on public.account_deletion_requests for update to authenticated
  using (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  )
  with check (
    public.current_org_role(organization_id) in ('owner', 'admin')
    or public.is_platform_admin()
  );

create policy account_deletion_deny_delete
  on public.account_deletion_requests for delete to authenticated
  using (false);

create table if not exists public.privacy_preferences (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  subject_id text not null,
  purpose text not null,
  granted boolean not null,
  policy_version text not null,
  source text not null,
  evidence text,
  decided_at timestamptz not null default timezone('utc', now()),
  withdrawn_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint privacy_pref_subject_len check (char_length(subject_id) between 1 and 160),
  constraint privacy_pref_purpose_check check (
    purpose in (
      'marketing_email',
      'product_updates',
      'whatsapp_messaging',
      'analytics',
      'third_party_share'
    )
  ),
  constraint privacy_pref_policy_len check (char_length(policy_version) between 1 and 40),
  constraint privacy_pref_source_len check (char_length(source) between 1 and 80),
  constraint privacy_pref_evidence_len check (evidence is null or char_length(evidence) <= 500)
);

create unique index if not exists privacy_preferences_org_subject_purpose_uidx
  on public.privacy_preferences (organization_id, subject_id, purpose);

create trigger privacy_preferences_set_updated_at
  before update on public.privacy_preferences
  for each row
  execute function public.set_updated_at();

alter table public.privacy_preferences enable row level security;
alter table public.privacy_preferences force row level security;

create policy privacy_preferences_select_member
  on public.privacy_preferences for select to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin());

create policy privacy_preferences_insert_member
  on public.privacy_preferences for insert to authenticated
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy privacy_preferences_update_member
  on public.privacy_preferences for update to authenticated
  using (public.is_org_member(organization_id) or public.is_platform_admin())
  with check (public.is_org_member(organization_id) or public.is_platform_admin());

create policy privacy_preferences_deny_delete
  on public.privacy_preferences for delete to authenticated
  using (false);
