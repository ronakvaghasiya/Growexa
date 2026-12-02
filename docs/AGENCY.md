# Agency Management (SCRUM-20)

| Field | Value |
| --- | --- |
| Updated | 2026-12-02 |
| Tickets | SCRUM-241…250 (T-217…T-226) |
| Flag | `FEATURE_FLAGS.agencyClientsLive = true` |

## Gates

- UI + schema ship for agency workspaces/clients/team.
- Data reads/mutations fail-closed without Supabase keys (`dashboardSupabaseReady()`).
- No fabricated client lists, campaign metrics, or GMV.
- White-label branding validates logo path + colors; required disclosures preserved; no unlicensed third-party white labeling.
- Billing quotas atomic in domain; live charges still require Razorpay + `billingLive`.

## Schema

Migration `20261202150000_agency_management.sql` + write RPCs `20261202160000_agency_client_link_write.sql` + `20261202170000_agency_team_invite_write.sql` + `20261202180000_agency_approvals_write.sql` + `20261202190000_agency_tasks_write.sql` + `20261202200000_agency_reports_write.sql` + `20261202210000_agency_branding_write.sql` + `20261202220000_agency_workspace_settings_write.sql`:

- `agency_workspace_settings` — agency workspace context (timezone / display name / notes)
- `agency_upsert_workspace_settings` — security-definer upsert (owner/admin; IANA timezone; INR currency fixed)
- `agency_client_links` — explicit agency↔client; revoke sets `revoked_at` immediately
- `agency_create_client_link` / `agency_revoke_client_link` — security-definer create/revoke (owner/admin only; fail-closed cross-tenant)
- `agency_team_invitations` — expiring, single-use (`token_hash` only; plaintext never stored)
- `agency_create_team_invitation` / `agency_revoke_team_invitation` — security-definer create/revoke (owner/admin; seat quota; no privilege escalation to team owner for org admin)
- `agency_accept_team_invitation` — redeem by token hash (email must match auth user; single-use; no fake SMTP send)
- `agency_membership_audit` — append-only membership changes
- `agency_client_permissions` — client-scoped owner/manager/staff (default deny)
- `agency_approval_requests` + `agency_approval_decisions` — versioned decisions
- `agency_create_approval_request` / `agency_decide_approval` — security-definer create/decide (active link required; owner/admin create; decide also allows designated reviewer / client member / client:approve roles)
- `agency_tasks` + `agency_task_activity` — client-scoped tasks
- `agency_create_task` / `agency_update_task_status` — security-definer create/status (active link required; owner/admin create; status update also allows `has_agency_client_access`; cancel/complete via status transitions + activity)
- `agency_client_reports` — sourced metrics only (`source_label`); status `draft|published|archived`
- `agency_create_report` / `agency_update_report_status` — security-definer create/publish/archive (active link required; owner/admin create; status update also allows `has_agency_client_access`; metrics null unless sourced — never invented)
- `agency_branding` — approved agency branding for exports
- `agency_upsert_branding` — security-definer upsert (owner/admin; logo storage-relative only; disclosure must mention Growexa; also upserts `agency_workspace_settings.display_name`)
- `agency_quota_snapshots` — clients/seats used vs limits

Helpers: `is_agency_client_linked`, `has_agency_client_access` (RLS).

## Surfaces

| Path | Purpose |
| --- | --- |
| `/app/clients` | Create / list / revoke authorized client links |
| `/app/agency/settings` | Upsert workspace settings (timezone / display name / notes) |
| `/app/agency/team` | Create / list / revoke pending invites; one-time redeem link flash (email delivery pending SMTP) |
| `/invite/agency` | Accept / redeem invite by token (login + matching email required) |
| `/app/agency/dashboard` | Multi-client aggregate (authorized only) |
| `/app/agency/approvals` | Create / list / approve / deny / cancel client approvals |
| `/app/agency/tasks` | Create / list / start / complete / cancel client-scoped tasks |
| `/app/agency/reports` | Create / list / publish / archive client reports |
| `/app/agency/branding` | Upsert white-label branding (name/logo/colors/disclosure) |
| `/app/agency/billing` | Quota / usage display |
| `/api/agency/clients` | GET/POST/DELETE fail-closed (session-scoped) |
| `/api/agency/invitations` | GET/POST/DELETE fail-closed (session-scoped; no fake email success) |
| `/api/agency/approvals` | GET/POST/PATCH fail-closed (session-scoped) |
| `/api/agency/tasks` | GET/POST/PATCH fail-closed (session-scoped) |
| `/api/agency/reports` | GET/POST/PATCH fail-closed (session-scoped) |
| `/api/agency/branding` | GET/PUT fail-closed (session-scoped; tenant agency branding only) |
| `/api/agency/settings` | GET/PUT fail-closed (session-scoped; owner/admin settings write) |

## Domain

`apps/dashboard/src/lib/agency/` — gates, permission matrix, clients, team, invitations, approvals, tasks, reports, branding, workspace settings, quotas + unit tests. Write paths: `client-link-actions.ts`, `invitation-actions.ts`, `approval-actions.ts`, `task-actions.ts`, `report-actions.ts`, `branding-actions.ts`, `workspace-actions.ts` + RPCs.

## Blockers

- Cloud Supabase + keys (SCRUM-8) for staging/production
- Docker socket for local `supabase start`
- Cloud SMTP for invite email delivery (invites persist with `email_delivery: pending_smtp`; redeem link can be shared out-of-band)
