# Agency Management (SCRUM-20)

| Field | Value |
| --- | --- |
| Updated | 2026-12-02 |
| Tickets | SCRUM-241…250 (T-217…T-226) |
| Flag | `FEATURE_FLAGS.agencyClientsLive = true` (MVP-primary) |

## Gates

- UI + schema ship for agency workspaces/clients/team.
- Data reads/mutations fail-closed without Supabase keys (`dashboardSupabaseReady()`).
- No fabricated client lists, campaign metrics, or GMV.
- White-label branding validates logo path + colors; required disclosures preserved; no unlicensed third-party white labeling.
- Billing quotas atomic in domain; live charges still require Razorpay + `billingLive`.

## Schema

Migration `20261202150000_agency_management.sql`:

- `agency_workspace_settings` — agency workspace context
- `agency_client_links` — explicit agency↔client; revoke sets `revoked_at` immediately
- `agency_team_invitations` — expiring, single-use (`token_hash`)
- `agency_membership_audit` — append-only membership changes
- `agency_client_permissions` — client-scoped owner/manager/staff (default deny)
- `agency_approval_requests` + `agency_approval_decisions` — versioned decisions
- `agency_tasks` + `agency_task_activity` — client-scoped tasks
- `agency_client_reports` — sourced metrics only (`source_label`)
- `agency_branding` — approved agency branding for exports
- `agency_quota_snapshots` — clients/seats used vs limits

Helpers: `is_agency_client_linked`, `has_agency_client_access` (RLS).

## Surfaces

| Path | Purpose |
| --- | --- |
| `/app/clients` | Authorized client roster (honest empty) |
| `/app/agency/settings` | Workspace settings |
| `/app/agency/team` | Invites + membership |
| `/app/agency/dashboard` | Multi-client aggregate (authorized only) |
| `/app/agency/approvals` | Client approval workflow |
| `/app/agency/tasks` | Client-scoped tasks |
| `/app/agency/reports` | Client reports |
| `/app/agency/branding` | White-label branding |
| `/app/agency/billing` | Quota / usage display |
| `/api/agency/clients`, `/invitations`, `/tasks` | Fail-closed APIs |

## Domain

`apps/dashboard/src/lib/agency/` — gates, permission matrix, clients, team, invitations, approvals, tasks, reports, branding, quotas + unit tests.

## Blockers

- Cloud Supabase + keys (SCRUM-8) for live E2E
- Docker socket for local `supabase start`
