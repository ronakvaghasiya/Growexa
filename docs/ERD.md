# Growexa Database ERD

| Field | Value |
| --- | --- |
| Updated | 2026-12-01 |
| Ticket | SCRUM-60 (T-036) |
| Epic | SCRUM-8 |
| Status | Provisional — migrations are source of truth |

## Scope

MVP bias: **agency + Lead CRM**. Marketplace campaign scale is schema-scaffolded only.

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
   ├── campaigns (organization_id)
   ├── creators (organization_id)
   └── audit_logs (organization_id nullable)

platform_admins (user_id)  — separate from org roles; never self-serve
```

## Tenant keys & ownership

| Table | Tenant key | Ownership notes |
| --- | --- | --- |
| `organizations` | `id` | Created via `complete_role_onboarding` RPC |
| `organization_memberships` | `organization_id` | Unique `(organization_id, user_id)` |
| `leads` | `organization_id` | Indexed `(org, status)`, `(org, created_at)` |
| `campaigns` | `organization_id` | Scaffold for later CRM/campaign work |
| `creators` | `organization_id` | Agency roster / future marketplace |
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

## Constraints & indexes (highlights)

- Unique org slug; unique membership pair
- Check constraints on name/slug lengths and slug format
- CRM list indexes on `organization_id` + status/created_at
- RLS force-enabled; anon has no policies → denied

## Blockers

- Cloud Supabase project + keys not provisioned (human)
- Local `supabase start` requires Docker socket access (blocked in this environment)
