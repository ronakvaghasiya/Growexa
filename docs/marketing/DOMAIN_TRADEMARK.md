# Brand Name & Domain Validation (SCRUM-290 / T-266)

| Field | Value |
| --- | --- |
| Date | 2026-12-02 |
| Status | Evidence logged — **owner decision + counsel pending** |
| Rule | No domain purchase or TM filing without explicit owner approval |

## Integrity

Public RDAP/DNS/HTTP only. No registrar account access. Ownership of any live host is **unconfirmed** by this agent.

---

## 1. Name under review

**Growexa** — used across monorepo, website brand, and planning docs.

---

## 2. Domain evidence (dated 2026-12-02)

### growexa.com

| Check | Result |
| --- | --- |
| RDAP | Registered; handle `2781081941_DOMAIN_COM-VRSN` |
| Registration | 2023-05-15T17:36:07Z |
| Expiration | 2031-05-15T17:36:07Z |
| Status | `client transfer prohibited` |
| Registrar (public) | Internet Invest, Ltd. dba Imena.ua (IANA 1112) |
| Nameservers | `lakas.ns.cloudflare.com`, `leah.ns.cloudflare.com` |
| A records | Cloudflare anycast (`104.26.10.48`, `104.26.11.48`, `172.67.70.171`) |
| HTTPS | HTTP/2 **403** with Cloudflare challenge (`cf-mitigated: challenge`) |
| Ownership | **Unknown to repo** — do not assume Growexa founders control it |

### growexa.in

| Check | Result |
| --- | --- |
| A | `13.204.212.183` |
| NS | AWS Route53 set (`ns-342…`, `ns-697…`, `ns-1714…`, `ns-1230…`) |
| HTTPS | HTTP/1.1 **200** (Apache/Debian; `Last-Modified: Sat, 17 Jan 2026`) |
| Ownership | **Unknown to repo** — content not asserted as Growexa product |

### Deploy placeholders

`docs/DOMAINS.md` still uses `example.com` placeholders until founder confirms owned hostnames for website / `app.` / `admin.`.

---

## 3. Trademark risk (agent scope)

| Check | Result |
| --- | --- |
| India TM / USPTO formal search | **Not performed** — requires counsel / owner account |
| UK Companies House free search | API requires auth; not used |
| Collision signals | Third-party hosts answering on `growexa.com` / `growexa.in` raise **name/domain conflict risk** until ownership clears |

**Do not** file trademarks or buy domains from this ticket without owner instruction.

---

## 4. Recommended owner decisions

1. Confirm whether Growexa already owns `growexa.com`, `growexa.in`, or another apex.
2. If not owned: choose acquire vs alternate name/domain; **no purchase without approval**.
3. Engage IP counsel for India (+ optional US/EU) clearance before paid ads or TM claims.
4. Update `docs/DOMAINS.md` with confirmed hostnames only after ownership proof.

---

## 5. Owner decision log

| Date | Decision | Decided by |
| --- | --- | --- |
| — | *Empty — awaiting founder* | — |

**Blocker B-MKT-290:** Owner ownership proof + trademark counsel gate before branding spend or registrar purchase.
