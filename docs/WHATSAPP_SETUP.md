# WhatsApp Cloud API setup (SCRUM-15 / T-155)

Honest checklist for Growexa WhatsApp automation. **WABA / Business Verification / template approvals are pending** — do not invent credentials or claim live messaging.

## Official sources (verify before changing contracts)

- [WhatsApp Cloud API overview](https://developers.facebook.com/docs/whatsapp/cloud-api/overview)
- [WhatsApp Business Platform pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- [Webhooks](https://developers.facebook.com/docs/graph-api/webhooks)
- Product policy: `docs/COMPLIANCE.md` Part C.3

## App configuration (developer console)

| Setting | Expected |
| --- | --- |
| App type | Business |
| Product | WhatsApp |
| Webhook callback | `{NEXT_PUBLIC_APP_URL}/api/whatsapp/webhook` |
| Webhook verify token | Matches `META_WEBHOOK_VERIFY_TOKEN` (server-only) |
| OAuth redirect | `{NEXT_PUBLIC_APP_URL}/api/whatsapp/oauth/callback` |
| Subscribe fields | `messages` (and statuses as configured) |

## Permissions / scopes (indicative)

| Permission | Purpose | Gate |
| --- | --- | --- |
| `whatsapp_business_management` | WABA / phone assets | App Review / Business Verification |
| `whatsapp_business_messaging` | Send/receive | App Review; messaging limits |

Code uses `APPROVED_WA_SCOPES` in `apps/dashboard/src/lib/whatsapp/scopes.ts`.

## Messaging policy (Growexa)

- **Unsolicited / cold outreach excluded** (`COMPLIANCE.md`).
- Session (non-template) replies only inside open **24-hour** customer service window.
- Outside window: **approved templates only**, with opt-in rules (marketing requires explicit opt-in).
- Opt-out (`STOP` etc.) blocks automated sends server-side.
- Live outbound requires Meta app credentials + WABA env + `META_APP_REVIEW_STATUS=approved`.

## Cost configuration

Dated India anchors (confirm live Meta card before billing) live in `apps/dashboard/src/lib/whatsapp/rates.ts` and `docs/COST_MODEL.md`:

| Category | USD / delivered msg (IN, 2026-10-01 card) |
| --- | --- |
| Marketing | 0.0118 |
| Utility / auth / service | 0.0014 |

Estimated vs billed are tracked separately; workspace spend caps deny further automated sends when exceeded.

## Env keys (optional — fail closed when unset)

See `apps/dashboard/.env.example`:

- Shared Meta: `META_APP_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `META_APP_REVIEW_STATUS`, `META_GRAPH_API_VERSION`
- WA: `WA_PHONE_NUMBER_ID`, `WA_BUSINESS_ACCOUNT_ID`, `WA_ACCESS_TOKEN`
- Encryption: `WA_TOKEN_ENCRYPTION_KEY` or fallback `IG_TOKEN_ENCRYPTION_KEY` (32-byte hex)

## Approval status (do not invent)

| Gate | Status |
| --- | --- |
| WABA setup | **Pending** (B-META-2) |
| Business Verification | **Pending** |
| Template approvals | **Pending** |
| Meta App Review / Advanced Access | **Pending** (B-META-1) |
| Production messaging activation | **Blocked** |

Record evidence updates in `docs/META_REVIEW_EVIDENCE.md`.
