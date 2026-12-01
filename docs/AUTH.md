# Authentication (SCRUM-8)

| Field | Value |
| --- | --- |
| Updated | 2026-12-01 |
| Epic | SCRUM-8 |
| Package | `@growexa/auth` |

## Flows

| Flow | Route(s) | Notes |
| --- | --- | --- |
| Register | `/register` (dashboard) | Email/password; email verification required before workspace access |
| Login / logout | `/login`, server action logout | Generic invalid-credential error |
| Google OAuth | `/auth/google`, `/auth/callback` | Stubbed until Google client secrets provisioned |
| Email verify | `/verify-email`, `/auth/callback` | Resend with basic rate limit; middleware gate via `resolveAuthGate` |
| Password reset | `/forgot-password`, `/reset-password` | Enumeration-safe generic response; expired/policy errors surfaced |
| Role onboarding | `/onboarding` | RPC `complete_role_onboarding`; no admin self-reg; error codes surfaced |
| Protected dashboard | `/app/*` | Session + verified email + completed onboarding |
| Admin + MFA | `/admin/*` (legacy `/privileged` → redirect) | Platform admin + AAL2 MFA assurance |

## Roles

- Self-serve: `creator` \| `brand` \| `agency` \| `business`
- Org membership: `owner` \| `admin` \| `member`
- Platform admin: `platform_admins` table only (operator-provisioned)
- Permissions matrix: `@growexa/auth` `can()` — default deny

## Admin MFA

- Admin sessions must present Supabase MFA assurance level `aal2`.
- Enrollment/recovery documented for operators; recovery must not grant access without AAL2.
- Non-MFA admin sessions redirected to `/mfa`.
- Platform admin roles: `super_admin` \| `support` \| `moderation` \| `finance` (column on `platform_admins`; no self-promotion).

## Redirect allowlist

Only same-origin relative paths starting with `/` (not `//`) are accepted as `next` redirects.

## Unit coverage (no live keys)

- Password policy, redirect allowlist, role assertions, tenant helpers, MFA AAL
- `resolveAuthGate` — unconfigured / unauthenticated / unverified / onboarding / pass
- `isSupabaseConfigured` / `requireSupabasePublic`

## Blockers (live E2E)

Re-checked 2026-12-01 — still blocked; see `docs/SUPABASE.md` for Docker/group evidence.

| Need | Env / action |
| --- | --- |
| Running Supabase (local or cloud) | Docker group membership **or** cloud project |
| Public app keys | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| Server secret | `SUPABASE_SERVICE_ROLE_KEY` (never client) |
| Google OAuth | Google client ID/secret in Supabase Auth providers |
| Verify / reset email | SMTP + Auth email templates in Supabase dashboard |

Until those exist, tickets SCRUM-59 / 64 / 65 / 67 / 68 / 69 stay **In Progress** — code/docs complete, live AC not proven.
