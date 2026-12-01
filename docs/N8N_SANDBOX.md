# Local n8n sandbox (SCRUM-58 / T-034)

## Goal

Isolated local n8n for webhook experiments with **dummy credentials**, **inactive workflows**, and **signed webhook testing**. Not publicly exposed.

## Prerequisites / gates

| Gate | Status |
| --- | --- |
| n8n commercial licensing reviewed | Documented Done in SCRUM-29 |
| Workflow commercial usage rights | Documented Done in SCRUM-30 |
| Env templates (`T-031`) | Required before real secrets |
| Public exposure | **Forbidden** — bind to `127.0.0.1` only |

## Run locally

```bash
cd infra/n8n
cp .env.example .env   # dummy values only
docker-compose up -d
```

UI: `http://127.0.0.1:5678`  
Default dummy user/password are in `.env.example` — rotate before any shared environment.

## Hard rules

1. Do not publish ports to `0.0.0.0` / LAN / internet.
2. Keep workflows **inactive** until a ticket explicitly activates a named flow.
3. Use dummy API keys only; never paste production Meta/WhatsApp/Razorpay secrets.
4. Webhook endpoints must verify signatures (HMAC) — see `infra/n8n/webhook-signature.md`.
5. Tear down with `docker-compose down` when idle.

## Verification checklist

- [ ] Compose binds `127.0.0.1:5678`
- [ ] No production credentials in `infra/n8n/.env`
- [ ] Sample workflow imported as inactive
- [ ] Signature verification sample passes locally

## Blocker note

Docker daemon must be available on the developer machine. If Docker is unavailable in CI/agent environments, treat runtime bring-up as a local-dev step; the compose + docs still satisfy the sandbox deliverable.
