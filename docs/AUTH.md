# Authentication (SCRUM-8)

| Field | Value |
| --- | --- |
| Updated | 2026-12-02 |
| Epic | SCRUM-8 |
| Package | `@growexa/auth` |

## Flows

| Flow | Route(s) | Notes |
| --- | --- | --- |
| Register | `/register` (dashboard) | Email/password; email verification required before workspace access (when autoconfirm off) |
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
- `@growexa/auth` tests: **37/37 pass** (2026-12-02)

## Live local verification (2026-12-02)

Prereq: Docker via `sg docker` / re-login; `npx supabase start`; keys from `status -o env` in app `.env.local` (see `docs/SUPABASE.md`).

| Check | Result |
| --- | --- |
| Signup | **200**, user created |
| Duplicate signup | **422**, safe failure |
| Login / bad password | **200** / **400** |
| Logout | **204** |
| Password recover | **200**; Mailpit reachable |
| Onboarding RPC | **200** with `(p_role, p_organization_name, p_display_name)`; `platform_admin` / invalid → `invalid_role` |
| Google provider | **disabled** locally (`external.google=false`) — needs Google Cloud client secrets |
| Email verify (prod path) | Local `mailer_autoconfirm=true` auto-confirms; Mailpit present for templates. **Cloud SMTP + templates still required** when autoconfirm is off |

## Remaining human (cloud / prod)

| Need | Action |
| --- | --- |
| Google OAuth | Client ID/secret in Supabase Auth providers (SCRUM-66 code ready; provider off until secrets) |
| Verify / reset email (cloud) | SMTP + Auth email templates; turn off autoconfirm for real verify gating |
| Cloud project | Optional `link` + `db push` — do not invent project refs |
