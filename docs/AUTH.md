# Authentication (SCRUM-8)

| Field | Value |
| --- | --- |
| Updated | 2026-12-01 |
| Epic | SCRUM-8 |
| Package | `@growexa/auth` |

## Flows

| Flow | Route(s) | Notes |
| --- | --- | --- |
| Register | `/register` (dashboard) | Email/password; email verification required before gated app |
| Login / logout | `/login`, server action logout | Generic invalid-credential error |
| Google OAuth | `/auth/google`, `/auth/callback` | Stubbed until Google client secrets provisioned |
| Email verify | `/verify-email`, `/auth/callback` | Resend with basic rate limit |
| Password reset | `/forgot-password`, `/reset-password` | Enumeration-safe generic response |
| Role onboarding | `/onboarding` | RPC `complete_role_onboarding`; no admin self-reg |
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

## Blockers

- Live Supabase URL/keys (human)
- Google OAuth client ID/secret (human)
- SMTP / email templates in Supabase dashboard (human)
- Local Docker for full integration against PostgREST (blocked here)
