# Growexa Database ERD

| Field | Value |
| --- | --- |
| Updated | 2026-12-02 |
| Ticket | SCRUM-60 (T-036); SCRUM-204 marketplace; SCRUM-216 regional media; SCRUM-228 campaigns; SCRUM-241 agency |
| Epic | SCRUM-8 / SCRUM-17 / SCRUM-18 / SCRUM-19 / SCRUM-20 |
| Status | Provisional — migrations are source of truth |

## Scope

Primary live paths: **agency + Lead CRM**. Agency management schema ships with `agencyClientsLive=true` (data fail-closed without Supabase). Creator marketplace + regional media + campaigns schemas ship fail-closed (`marketplaceLive=false`, `regionalMediaLive=false`, `campaignsLive=false`); no seed listings/GMV/clients.

## Entities

```
auth.users
   │ 1:1
   ▼
profiles ────────────────────────────┐
   │                                 │
   │ N:M via memberships             │ optional profile_user_id
   ▼                                 ▼
organizations ◄── organization_memberships
   │
   ├── leads (organization_id tenant key)
   │     ├── lead_activities (append-only)
   │     ├── lead_follow_ups
   │     ├── lead_assignments
   │     └── lead_email_deliveries
   ├── lead_ingest_credentials / lead_ingest_receipts
   ├── ai_usage_events / automation_dispatches
   ├── campaigns (organization_id) + campaign_* (SCRUM-19; see below)
   ├── creators (organization_id) — agency roster
   ├── agency_* (SCRUM-20; see below)
   ├── marketplace_* (SCRUM-17; see below)
   ├── regional_media_* (SCRUM-18; see below)
   └── audit_logs (organization_id nullable)

platform_admins (user_id)  — separate from org roles; never self-serve

marketplace_categories
marketplace_creator_profiles (org + owner_user_id; private contact)
   ├── marketplace_creator_metrics (null ≠ zero)
   ├── marketplace_services (price_minor INR)
   ├── marketplace_media_kit_shares (token_hash; revocable)
   ├── marketplace_verification_requests (private evidence path)
   ├── marketplace_earnings_ledger (empty until settlement)
   └── marketplace_reviews
marketplace_campaign_applications (unique profile+campaign)
marketplace_brand_shortlist (unique org+profile)

regional_media_regions (canonical Gujarat IDs; not listings)
regional_media_pages (org + owner; unique platform+handle; private contact)
   ├── regional_media_page_regions (multi-region)
   ├── regional_media_verification_requests (private evidence)
   ├── regional_media_services (versioned INR offers)
   └── regional_media_publication_proofs
regional_media_campaign_selections → selection_items → quotes → bookings
regional_media_campaign_reports (null ≠ zero; source-labeled)
regional_media_import_batches → import_rows (authorized; no scrape)

campaigns (extended lifecycle / wizard / budget_total_minor INR)
   ├── campaign_status_history
   ├── campaign_participants
   ├── campaign_briefs (versioned)
   ├── campaign_budget_allocations → campaign_quote_snapshots
   ├── campaign_invitations / campaign_applications (+ history)
   ├── campaign_deliverables → campaign_deliverable_submissions
   ├── campaign_timeline_events
   ├── campaign_threads → campaign_messages → message_reports
   ├── campaign_commission_rules → campaign_commission_snapshots
   ├── campaign_settlements (idempotent; no escrow)
   └── campaign_completion_reports (null ≠ zero; source-labeled)

agency_workspace_settings
agency_client_links (explicit; revocable)
agency_team_invitations (single-use + expiry) → agency_membership_audit
agency_client_permissions (owner/manager/staff; default deny)
agency_approval_requests → agency_approval_decisions (versioned)
agency_tasks → agency_task_activity
agency_client_reports (source-labeled; draft|published|archived)
agency_branding (disclosures required)
agency_quota_snapshots (clients/seats)
```

## Tenant keys & ownership

| Table | Tenant key | Ownership notes |
| --- | --- | --- |
| `organizations` | `id` | Created via `complete_role_onboarding` RPC |
| `organization_memberships` | `organization_id` | Unique `(organization_id, user_id)` |
| `leads` | `organization_id` | Indexed `(org, status)`, `(org, created_at)` |
| `campaigns` | `organization_id` | SCRUM-19 management; lifecycle + wizard fields |
| `campaign_*` | `organization_id` | Briefs/budgets/invites/deliverables/settlements |
| `creators` | `organization_id` | Agency roster / future marketplace |
| `agency_client_links` | `agency_organization_id` | Explicit link; revoke immediate |
| `agency_client_permissions` | `agency_organization_id` + client | Client-scoped RBAC |
| `agency_tasks` / `agency_approval_*` | agency + client | Authorized client scope only |
| `marketplace_creator_profiles` | `organization_id` | Owner edits; directory via opt-in + published |
| `marketplace_services` | `organization_id` | Draft/publish; minor-unit INR |
| `marketplace_brand_shortlist` | `organization_id` | Brand tenant isolation |
| `marketplace_earnings_ledger` | `organization_id` | Admin/service write; no invented balances |
| `regional_media_pages` | `organization_id` | Unique `(platform, handle)`; directory via verified + opt-in |
| `regional_media_bookings` | `organization_id` + `owner_organization_id` | Idempotent; payment_allowed false until provider |
| `regional_media_import_batches` | `organization_id` | Admin-only; source/date/permission required |
| `audit_logs` | `organization_id` | Append via definer/service role |
| `profiles` | n/a (user-owned) | FK → `auth.users`; owner-only RLS |
| `platform_admins` | n/a | Operator-provisioned only |

## Roles

| Layer | Values | Notes |
| --- | --- | --- |
| Org type / self-serve onboarding | `creator`, `brand`, `agency`, `business` | Maps to `organizations.org_type` |
| Membership role | `owner`, `admin`, `member` | Workspace RBAC |
| Platform admin | `platform_admins` row | Separate admin app; MFA required in app layer |

## Migration order

1. `20251201120000_init_extensions_and_helpers.sql`
2. `20251201120100_profiles.sql`
3. `20251201120200_organizations_memberships.sql`
4. `20251201120300_crm_and_audit.sql`
5. `20251201120400_rls_policies.sql`
6. `20251201120500_onboarding_rpc.sql`
7. `20251201220000_admin_panel.sql`
8. `20251201230000_lead_crm.sql`
9. … later feature migrations …
10. `20261202120000_creator_marketplace.sql` (SCRUM-17)
11. `20261202130000_regional_media.sql` (SCRUM-18)
12. `20261202140000_campaign_management.sql` (SCRUM-19)
13. `20261202150000_agency_management.sql` (SCRUM-20)

## Constraints & indexes (highlights)

- Unique org slug; unique membership pair
- Check constraints on name/slug lengths and slug format
- CRM list indexes on `organization_id` + status/created_at
- RLS force-enabled; anon has no policies → denied

## Blockers

- Optional cloud Supabase project + keys (human) — local `supabase start` verified (Docker via `sg docker`)
- Google OAuth secrets + cloud SMTP remain human for production auth paths
