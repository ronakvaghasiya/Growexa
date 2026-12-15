# Authentication (SCRUM-8)

| Field | Value |
| --- | --- |
| Updated | 2026-12-15 (Batch C register Google CTA) |
| Epic | SCRUM-8 |
| Package | `@growexa/auth` |

## Flows

| Flow | Route(s) | Notes |
| --- | --- | --- |
| Register | `/register` (dashboard) | Email/password; email verification required before workspace access (when autoconfirm off) |
| Login / logout | `/login`, server action logout | Generic invalid-credential error |
| Google OAuth | dashboard `/login` + `/register` → `startGoogleOAuthAction` → `/auth/callback` | Local provider enabled in `supabase/config.jsonc` via `env(SUPABASE_AUTH_EXTERNAL_GOOGLE_*)`; secrets only in gitignored `supabase/.env`. Honest `google_oauth_pending` when provider URL fails; cloud client still owner-gated |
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

### Operator MFA enroll (local — admin screenshots)

Use the seeded operator from gitignored `supabase/.env.seed` (`SEED_OPERATOR_EMAIL` / `SEED_OPERATOR_PASSWORD`). Never commit or paste TOTP secrets into the repo, chat, or docs. Secrets appear once in the `/mfa` UI during enrollment (QR + manual secret) and are never logged or put in URLs.

1. Ensure local Supabase has TOTP MFA enroll/verify enabled (`supabase/config.jsonc` → `auth.mfa.totp`) and `apps/admin` env points at localhost; run `pnpm seed:local` if the operator row is missing.
2. Sign in at admin `/login` with the operator credentials.
3. Middleware sends AAL1 sessions to `/mfa`.
4. On `/mfa`, use **Start TOTP enrollment**. The page shows a scannable QR and a one-time manual secret — add that factor to **your** authenticator app, then enter the code to confirm.
5. If an **incomplete** (unverified) factor exists without a visible secret, use **Cancel incomplete enrollment**, then start again so QR/secret can be shown.
6. After AAL2, `/admin/*` screenshots are allowed. Do not invent a factor secret or commit authenticator material.

Optional local helper: `node ./scripts/screenshot-admin-aal2.mjs` enrolls ephemerally in-memory (never prints/writes TOTP), captures admin shell shots under `docs/assets/batch-g/`, then unenrolls so the seed operator is not left locked. Prefer human authenticator enrollment for lasting operator AAL2.

Recovery must re-verify MFA. Recovery alone does not authorize privileged routes.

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
| Google provider | **enabled** in `config.jsonc` with env refs; needs Client ID/Secret in `supabase/.env` then `supabase stop && start` (no db reset) |
| Email verify (prod path) | Local `mailer_autoconfirm=true` auto-confirms; Mailpit present for templates. **Cloud SMTP + templates still required** when autoconfirm is off |

## Local seed users (Batch E)

See `docs/SUPABASE.md` → **Local Auth seed**. `pnpm seed:local` provisions a platform operator + one empty tenant via Auth Admin API (gitignored `supabase/.env.seed`). Not for production. No fabricated leads/GMV.

## Remaining human (cloud / prod)

| Need | Action |
| --- | --- |
| Google OAuth | Paste Client ID/Secret into `supabase/.env` as `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` / `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`; Google Console redirect `http://127.0.0.1:54321/auth/v1/callback` |
| Verify / reset email (cloud) | SMTP + Auth email templates; turn off autoconfirm for real verify gating |
| Cloud project | Optional `link` + `db push` — do not invent project refs |
