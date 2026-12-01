# Growexa Compliance — n8n, Workflow IP, Meta APIs

| Field | Value |
| --- | --- |
| Research date | 2026-12-01 |
| Tickets | SCRUM-29 (n8n licensing), SCRUM-30 (workflow rights), SCRUM-31 (Meta APIs) |
| Epic | SCRUM-5 |
| Status | Research draft — **approvals pending**; commercial use gated |
| Related docs | `PRD.md`, `BUSINESS_RULES.md`, `COST_MODEL.md` |

---

## Integrity legend

| Label | Meaning |
| --- | --- |
| **Verified (public docs)** | Cited from vendor/official documentation |
| **Repo fact** | Based on inspectable workspace state |
| **Intended architecture** | Proposed Growexa deployment — needs confirmation |
| **Blocker** | Written confirmation or App Review still missing |
| **Excluded** | Explicitly out of product policy |

---

## Part A — n8n commercial licensing (SCRUM-29)

### A.1 Verified (public docs)

Source: [n8n Community License FAQ](https://docs.n8n.io/n8n-community-license/community-license/license-faq) (Sustainable Use License / SUL), accessed 2026-12-01.

**Allowed under Community / SUL (examples from FAQ):**

- Use self-hosted n8n for internal business / personal / research.
- Build automations **for clients on your instance** if clients **cannot** create/edit workflows.
- Charge for workflow creation, setup, maintenance, training, consultancy.
- Use n8n **behind the scenes** in your product where users trigger automations you built (even connecting their accounts), without configuring workflow logic.
- Run multiple community instances.

**Not allowed under Community / SUL (examples from FAQ):**

- Host n8n as a service where clients **build** workflows.
- Let external end users build/configure workflows via custom UI, API, MCP, or AI agent on their behalf.
- Fork to launch a competing automation product.
- White-label by removing n8n branding.
- Use enterprise features needing a license key without Enterprise.

**OEM:** Embedding the n8n editor for end customers requires a **separate OEM agreement** and retains n8n branding ([OEM deploy docs](https://docs.n8n.io/deploy/host-n8n/deploy-as-an-oem-integration), [n8n OEM](https://n8n.io/oem/)). Pricing **pending quote**.

Contact channels (public): `license@n8n.io`, `sales@n8n.io`.

### A.2 Intended Growexa deployments (proposed)

| Mode | Description | MVP fit | License posture (interpretation) |
| --- | --- | --- | --- |
| **A. Agency-owned backend** | Growexa/agency operates n8n; clients receive outputs only | **Preferred for MVP** | Aligns with FAQ “automation agency” example — **still confirm in writing** |
| **B. Client-owned instance** | Install/configure on client infra; Growexa does not host multi-tenant n8n | Allowed for consulting per FAQ if not also competing as hosted n8n Cloud | Confirm edge cases with license@ |
| **C. SaaS silent backend** | Growexa product triggers pre-built workflows; users never edit graph | Possible later | FAQ allows if users don’t configure logic — **confirm architecture** |
| **D. Embedded workflow builder** | Users build automations in Growexa UI powered by n8n | **Future / avoid until licensed** | Requires Enterprise/OEM — **blocked** |

**Proposed decision (`PRD.md`):** MVP automation = Mode **A** or **B** only. No Mode **D** in MVP.

### A.3 Written confirmation status

| Item | Status |
| --- | --- |
| Email to license@n8n.io describing Modes A/B/C | **Not sent** — **Blocker B-N8N-1** |
| Signed OEM/Enterprise agreement | **None** |
| Assumption of compliance without reply | **Forbidden** |

---

## Part B — Workflow commercial usage rights (SCRUM-30)

### B.1 Repo provenance inventory

| Check | Result | Type |
| --- | --- | --- |
| Workspace `/home/cp/CP/Growexa` content | README + `.gitignore` only; **no** `workflows/`, n8n JSON, or third-party template pack in repo | **Repo fact** (2026-12-01) |
| Vendored marketplace templates | **None found** | **Repo fact** |
| Provenance manifest | **None** | **Repo fact** |

### B.2 Rules

1. **No commercial copying** of third-party n8n templates, YouTube “pack” workflows, or paid template marketplaces **without** written license evidence (invoice, license grant, or public OSI-compatible terms covering commercial use).
2. If a workflow’s origin is unknown → treat as **unlicensed**; do not ship.
3. **Original-build alternative:** Growexa engineers (or contractors under IP assignment) implement workflows from scratch against official API docs; store provenance in a future `docs/workflow-provenance.md` (not created until workflows exist).

### B.3 Inventory table (living)

| Workflow ID | Source | License evidence | Commercial use | Alternative |
| --- | --- | --- | --- | --- |
| — | — | — | None in repo | Build original when needed |

**Blocker B-WF-1:** Before any client delivery that reuses an external template, attach license evidence to this table.

---

## Part C — Meta Instagram & WhatsApp requirements (SCRUM-31)

### C.1 Product policy

| Policy | Status |
| --- | --- |
| **Unsolicited messaging** (cold spam / non-consensual outreach via APIs) | **Excluded** from Growexa product design |
| IG/WA automation **at scale** in MVP | **Out of scope** (`PRD.md`) until gates below clear |
| CRM storing leads captured by humans/forms | Allowed from Meta perspective as normal SaaS data — still need privacy policy / DPDP alignment (**pending legal**) |

### C.2 Instagram Messaging — verified from official docs

Sources (2026-12-01):

- [Send Messages (IG API with Instagram Login)](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api)
- [Instagram Platform overview](https://developers.facebook.com/documentation/instagram-platform/overview/)
- [App Review for Instagram API](https://developers.facebook.com/docs/instagram-platform/app-review/)
- [Webhooks for Instagram](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-instagram/)
- [Human Agent feature](https://developers.facebook.com/docs/features-reference/human-agent/)

| Topic | Verified summary |
| --- | --- |
| Conversation start | User messages the professional account first (Feed, posts, story mentions, etc.) |
| Standard messaging window | Typically **24 hours**; up to **7 days** for first message after Click-to-Direct ads (per Meta overview/changelog) |
| Human Agent | Tag allows human replies within **7 days** of user message; requires App Review + business verification |
| Permissions (IG Login path) | e.g. `instagram_business_basic`, `instagram_business_manage_messages` (+ others by feature) |
| Webhooks | Subscribe to messaging-related fields (e.g. `messages`, opt-ins, postbacks, etc. per messaging guide) |
| Access level | **Standard Access** may suffice for accounts you own/manage; **Advanced Access** + **App Review** required to serve **other businesses** (Tech Provider) |
| Live webhooks | Business apps generally need Advanced Access; additional conditions (permissions granted, etc.) per webhooks doc |

**Approvals pending:** Meta App Review, Business Verification, Advanced Access — **not obtained**.

### C.3 WhatsApp Cloud API — verified from official docs

Sources:

- [WhatsApp Business Platform pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- Messaging limits overview via Meta docs / BSP summaries citing Meta (portfolio-level limits; new portfolios often start ~**250** unique users / 24h for business-initiated, scaling to 2k / 10k / 100k / unlimited)

| Topic | Verified summary |
| --- | --- |
| Pricing model | Per **delivered** business→user message; category × market (since 2025-07-01 per-message model) |
| Categories | Marketing, utility, authentication, service (+ Meta Business Agent token pricing) |
| User→business | Not charged by Meta for the user message itself |
| Service window | Non-template messages only inside open **24-hour** customer service window |
| Templates | Required to message outside window; categorization rules apply |
| India list rates (2026-10-01 card) | Marketing **$0.0118**; utility/auth/service **$0.0014** (USD) — confirm live card before billing |
| Unsolicited | Template + opt-in/quality rules apply; Growexa **excludes** spam use cases |

**Approvals pending:** WABA setup, Business Verification, template approvals, display name, any BSP contract — **not obtained**.

### C.4 Feature → permission → gate map (planning)

| Desired feature | Permissions / components (indicative) | Review / limit gate | MVP? |
| --- | --- | --- | --- |
| Store leads from website forms | N/A Meta | Privacy policy | Yes |
| IG comment → DM automation for **many** client accounts | IG messaging perms + webhooks + Advanced Access | App Review; messaging windows; quality | **No** |
| Human inbox for IG | Messaging perms + Human Agent feature | App Review | Future |
| WA utility notifications | Cloud API + templates | Template approval; messaging limits | Future |
| WA marketing broadcasts | Marketing templates | Opt-in, quality, pricing | Future — high compliance risk |

---

## Assumptions

1. MVP can ship Lead CRM without Meta messaging APIs.
2. Agency Mode A n8n use is the intended near-term path — still needs email confirmation.
3. No third-party workflows exist yet to clear.

---

## Pending founder approval

1. Authorize email to `license@n8n.io` with Modes A/B/C description.
2. Confirm zero tolerance on unsolicited messaging.
3. Decide when to start Meta Tech Provider / App Review investment.
4. Engage privacy counsel for India DPDP + privacy policy (downstream SCRUM-87).

---

## Blockers

| ID | Blocker | Required human action |
| --- | --- | --- |
| B-N8N-1 | No written n8n confirmation | Email license@n8n.io; archive reply here |
| B-N8N-2 | OEM/Enterprise quote unknown | sales@n8n.io if Mode D ever needed |
| B-WF-1 | Any future external template | License evidence before use; else original build |
| B-META-1 | No App Review / Advanced Access | Submit only when product needs multi-business messaging |
| B-META-2 | No WABA / templates | Complete Meta Business setup before WA features |
| B-META-3 | Legal privacy baseline | Privacy policy + counsel before processing personal data at scale |

---

## Part D — Commercial licensing refresh (SCRUM-270)

| Check | Result | Type |
| --- | --- | --- |
| n8n Community/SUL review | Unchanged — Modes A/B preferred; Mode D blocked | Verified (public docs) + **B-N8N-1** |
| Third-party n8n templates in repo | Still **none** | Repo fact (2026-12-01) |
| Dependency licenses | Workspace packages `UNLICENSED` private; npm deps via lockfile — full SPDX inventory not yet generated | Repo fact |
| Replace unlicensed components | N/A — no unlicensed templates present | Repo fact |

**SCRUM-270 acceptance:** written rights evidence **or** blocked status — **blocked on B-N8N-1** (email license@n8n.io) and optional SPDX pass before public distribution. No invented approvals.

---

## Change log

| Date | Change |
| --- | --- |
| 2026-12-01 | Initial compliance pack for SCRUM-29/30/31 |
| 2026-12-01 | SCRUM-270 licensing refresh + Part D |
