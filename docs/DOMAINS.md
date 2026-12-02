# Domains & SSL (SCRUM-23 / T-262)

| Surface | Intended hostname (placeholder) | Notes |
| --- | --- | --- |
| Website | `www` / apex | Public marketing |
| Dashboard | `app.` | Customer app; session cookies scoped |
| Admin | `admin.` | MFA + platform admin only |

Placeholders in `.env.*.example` use `example.com` until founder confirms owned domains.

## Acceptance requirements

1. **Domain ownership** confirmed in registrar / DNS provider (human).
2. **TLS** certificates issued by host (HTTPS redirects HTTP → HTTPS).
3. **Admin protected** — middleware requires platform admin + AAL2 (`apps/admin/src/middleware.ts`); `/privileged` → `/admin` redirect verified in unit/E2E.
4. No production TLS private keys in the repository.

## Verification (when DNS live)

```bash
curl -I https://www.<domain>
curl -I https://app.<domain>/api/health
curl -I https://admin.<domain>/api/health
# Expect: HTTP/2 200 or auth challenge; Strict-Transport-Security when configured at edge
```

**Current status:** domains not provisioned — ticket remains blocked on human DNS/ownership. App-level admin protection is implemented and tested without live DNS.
