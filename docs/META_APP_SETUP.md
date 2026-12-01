# Meta / Instagram developer app setup (SCRUM-164 / T-140)

Honest checklist for Growexa Instagram automation. **Approvals are pending** — do not claim App Review, Advanced Access, or Business Verification without evidence archived here.

## Official sources (verify before changing contracts)

- [Instagram Platform overview](https://developers.facebook.com/documentation/instagram-platform/overview/)
- [Messaging API (Instagram Login)](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api)
- [App Review for Instagram API](https://developers.facebook.com/docs/instagram-platform/app-review/)
- [Webhooks for Instagram](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-instagram/)
- [Human Agent feature](https://developers.facebook.com/docs/features-reference/human-agent/)
- Product policy: `docs/COMPLIANCE.md` Part C

## App configuration (developer console)

| Setting | Expected |
| --- | --- |
| App type | Business |
| Products | Instagram API with Instagram Login (preferred path for professional accounts) |
| Redirect URI | `{NEXT_PUBLIC_APP_URL}/api/instagram/oauth/callback` |
| Deauthorize callback | `{NEXT_PUBLIC_APP_URL}/api/instagram/data-deletion` (shared signed deletion endpoint) |
| Data deletion request | Same deletion endpoint |
| Webhook callback | `{NEXT_PUBLIC_APP_URL}/api/instagram/webhook` |
| Webhook verify token | Matches `META_WEBHOOK_VERIFY_TOKEN` (server-only) |

## Professional account requirements

1. Instagram **professional** (Business or Creator) account.
2. Linked Meta Business assets as required by current Meta docs for the chosen login path.
3. Test users / test Instagram accounts only until Advanced Access + App Review clear for multi-business Tech Provider use.
4. Growexa **agency Mode A** may operate on client accounts only after permissions + review gates allow serving other businesses.

## Permission matrix (indicative — re-check Meta docs)

| Permission / feature | Purpose | Access gate |
| --- | --- | --- |
| `instagram_business_basic` | Identity / account metadata | Standard may cover owned accounts |
| `instagram_business_manage_messages` | Send/receive DMs, private replies | App Review for Advanced / other businesses |
| Messaging webhooks (`messages`, comments as configured) | Inbound events | Live webhooks often need Advanced Access |
| Human Agent | Human replies within 7-day window | App Review + business verification |

Exact scope strings evolve — code uses `APPROVED_IG_SCOPES` in `apps/dashboard/src/lib/instagram/scopes.ts` and must stay aligned with this doc after founder/Meta updates.

## Review checklist (founders / ops)

- [ ] Meta App ID + App Secret provisioned in env (never committed)
- [ ] Webhook verify token + app secret set; signature verification enabled
- [ ] Token encryption key (`IG_TOKEN_ENCRYPTION_KEY`) provisioned
- [ ] Privacy policy + data deletion URL live and linked in Meta app
- [ ] Business Verification submitted / approved (**pending**)
- [ ] App Review submitted for required messaging permissions (**pending**)
- [ ] Advanced Access granted if serving third-party businesses (**pending**)
- [ ] Unsolicited / cold outreach remains product-excluded (`COMPLIANCE.md`)

## Env keys (optional — fail closed when unset)

See `apps/dashboard/.env.example`:

- `META_APP_ID`
- `META_APP_SECRET`
- `META_WEBHOOK_VERIFY_TOKEN`
- `IG_TOKEN_ENCRYPTION_KEY` (32-byte hex)
- `META_GRAPH_API_VERSION` (default `v21.0`)
- `META_APP_REVIEW_STATUS` (`pending` \| `approved` — default `pending`)

## Test account

Configure a Meta test Instagram professional account **only when credentials are available**. Until then, unit/integration tests use mocked providers. Live OAuth and outbound sends stay gated.

## Approval status (do not invent)

| Gate | Status |
| --- | --- |
| Meta App Review | **Pending** |
| Business Verification | **Pending** |
| Advanced Access (Tech Provider) | **Pending** |
| Production messaging activation | **Blocked** |

Record evidence updates in `docs/META_REVIEW_EVIDENCE.md`.
