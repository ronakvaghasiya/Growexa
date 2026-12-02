# TEMPLATE_EVAL

| Field | Value |
| --- | --- |
| Date | 2026-12-02 |
| Policy | Prefer free/MIT; **no purchase** without owner approval; adopt **patterns/components**, never clone competitor branding/assets |
| Baseline | Keep `@growexa/ui` + existing shadcn-compatible primitives + Volt Lattice tokens |

---

## Decision

**Do not purchase** Aceternity templates, Cruip paid kits, or any premium dashboard landing packs.  
**Adopt freely:** Magic UI MIT components (copy-paste), TailAdmin free MIT layout patterns, Kiranism shadcn dashboard MIT interaction patterns, public SaaS IA/CRO patterns from Linear/Stripe/Make/n8n/ManyChat/Influish (structure only).

---

## Website references

| Source | License / cost | Next/React/shadcn fit | Adopt | Avoid |
| --- | --- | --- | --- | --- |
| [ui.aceternity.com/templates](https://ui.aceternity.com/templates) | **Paid** — templates ~$49–$99; All-Access from ~$169; free sections limited | High (Next/React) | Motion/section **ideas** only | Buying full templates; copying proprietary code |
| [magicui.design](https://magicui.design) | **MIT** (open components); shadcn companion | Excellent | Animated bits (marquee, border beam, text shimmer) as optional copy-paste into website | Paid Magic UI Pro templates if any without approval |
| [cruip.com](https://cruip.com) | **Paid** commercial templates/bundles | HTML/React/Next variants | Layout rhythm inspiration | Purchase / code clone |
| [influish.com](https://influish.com) | Proprietary product site | n/a | Creator-marketplace IA cues | Branding/assets/copy |
| [manychat.com](https://manychat.com) | Proprietary | n/a | Automation demo storytelling, inbox metaphors | Visual clone |
| [make.com](https://make.com) | Proprietary | n/a | Workflow lattice / integration ecosystem framing | Asset clone |
| [linear.app](https://linear.app) | Proprietary | n/a | Density, motion restraint, product-first hero | Purple/dark clone clichés |
| [stripe.com](https://stripe.com) | Proprietary | n/a | Pricing honesty, docs clarity, trust hierarchy | Copy claims/prices |
| [n8n.io](https://n8n.io) | Product + OSS core (separate from UI) | n/a | Automation education tone | Shipping n8n UI; license gates remain |

## Dashboard / admin references

| Source | License / cost | Fit | Adopt | Avoid |
| --- | --- | --- | --- | --- |
| [shadcn-dashboard.kiranism.dev](https://shadcn-dashboard.kiranism.dev) ([repo](https://github.com/Kiranism/next-shadcn-dashboard-starter)) | **MIT**, free commercial | Next 16 / React 19 / Tailwind v4 / shadcn — **closer stack than ours (we’re on established Tailwind preset)** | Table filter URL sync, form density, empty/error parallel routes **patterns** | Clerk/auth/billing stack transplant; full template merge |
| [TailAdmin free-nextjs-admin-dashboard](https://github.com/TailAdmin/free-nextjs-admin-dashboard) | **MIT** | Next + Tailwind admin | Sidebar collapse, dense table chrome, filter bar patterns | Pulling entire TailAdmin CSS system over Volt Lattice |
| shadcnstore / shadcn-dashboard-landing-template | Typically **paid** storefront kits | Variable | — | **No purchase** without owner approval |

---

## Compatibility notes

- Growexa already has `@growexa/ui` (Button, Input, Card, Badge, EmptyState, layout shells) + Volt Lattice CSS variables.  
- Prefer extending `packages/ui` over introducing a second design system.  
- Magic UI / shadcn patterns should map onto existing tokens (`brand`, `ink`, `bg-*`).  
- Dashboard starter’s Clerk + TanStack Query SSR is **not** a drop-in — Growexa uses Supabase auth + server components.

---

## Recommended adoption map (later batches)

| Batch | Patterns only |
| --- | --- |
| 2 Website | Magic UI motion primitives; Linear/Stripe section hierarchy; Make-style integration strip |
| 3 Dashboard | Kiranism/TailAdmin density: sticky filters, compact PageHeader already started |
| 4 Admin | TailAdmin table/filter density; keep GatedPanel honesty |
| Never | Competitor logos, screenshots, or proprietary template source |

---

## Sources

- Browser inspect: Aceternity templates (pricing CTAs), Kiranism demo FAQ (MIT commercial)  
- GitHub LICENSE: TailAdmin MIT; Magic UI MIT  
- Product sites listed above (pattern references only)
