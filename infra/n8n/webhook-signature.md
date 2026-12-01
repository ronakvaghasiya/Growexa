# Signed webhook testing (local)

## Pattern

1. Upstream sends `X-Growexa-Signature: sha256=<hex>` over the raw body.
2. n8n (or a thin Next.js route later) recomputes `HMAC-SHA256(secret, rawBody)`.
3. Compare with constant-time equality; reject on mismatch.

## Local Node check

```bash
node <<'NODE'
const crypto = require('crypto');
const secret = process.env.N8N_WEBHOOK_HMAC_SECRET || 'local-hmac-secret-not-for-prod';
const body = '{"event":"ping","id":"local-1"}';
const sig = crypto.createHmac('sha256', secret).update(body).digest('hex');
console.log('X-Growexa-Signature: sha256=' + sig);
NODE
```

Keep workflows inactive until a feature ticket activates a named automation.
