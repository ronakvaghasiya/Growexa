# Meta review evidence & Instagram automation sandbox tests (SCRUM-178 / T-154)

## Actual approval status (2026-12-01)

| Item | Status | Evidence |
| --- | --- | --- |
| Meta App Review | **Pending** — not submitted / not obtained | `COMPLIANCE.md` B-META-1 |
| Business Verification | **Pending** | `COMPLIANCE.md` |
| Advanced Access | **Pending** | Official webhooks/messaging docs require it for multi-business live webhooks |
| Production IG sends | **Gated** in code | `isInstagramLiveSendAllowed()` returns false without credentials + `META_APP_REVIEW_STATUS=approved` |

Do **not** mark any of the above approved without attaching Meta console screenshots / confirmation emails in this file.

## Sandbox / unit coverage (no live Meta)

| Scenario | Result | Where |
| --- | --- | --- |
| Webhook challenge verify | Pass / reject wrong token | `webhooks.test.ts` |
| Invalid `X-Hub-Signature-256` | Rejected | `webhooks.test.ts` |
| Replay / duplicate event id | Deduped | `webhooks.test.ts` |
| OAuth invalid state / redirect | Rejected | `oauth.test.ts` |
| Expired / missing token disables sends | Denied | `tokens.test.ts`, `policy.test.ts` |
| Comment→DM / keyword / story eligibility | Policy + gate enforced; no unsolicited bulk | `automation.test.ts` |
| Template escape + length | Pass | `templates.test.ts` |
| Disconnect idempotent + token wipe | Pass | `disconnect.test.ts` |
| Data deletion signed request | Pass / reject bad sig | `deletion.test.ts` |
| Analytics reconcile from events only | Pass (no invented reach) | `analytics.test.ts` |

## Production gate

Live outbound Instagram messaging requires **all** of:

1. `META_APP_ID` + `META_APP_SECRET` + `IG_TOKEN_ENCRYPTION_KEY` configured
2. `META_APP_REVIEW_STATUS=approved` (human-set after evidence)
3. Connected account with non-expired decrypted token and required scopes
4. Messaging policy eligibility (user-initiated window, no opt-out, approved message type)

Until then UI shows **Agency-managed / Not connected / Pending Meta approval** — never fake “Connected to Instagram”.
