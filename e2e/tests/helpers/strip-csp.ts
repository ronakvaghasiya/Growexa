import type { BrowserContext } from "@playwright/test";

/**
 * Fallback only: strip CSP in the Playwright context (does not change server headers).
 *
 * Batch O ships a middleware CSP nonce pipeline for website/dashboard/admin.
 * Prefer running E2E against `next start` **without** stripping.
 *
 * Enable only when debugging a nonce regression:
 *   E2E_STRIP_CSP=1 pnpm --filter @growexa/e2e exec playwright test ...
 */
export function shouldStripCsp(): boolean {
  return process.env.E2E_STRIP_CSP === "1";
}

export async function stripCspHeaders(context: BrowserContext): Promise<void> {
  await context.route("**/*", async (route) => {
    const response = await route.fetch();
    const headers = { ...response.headers() };
    delete headers["content-security-policy"];
    delete headers["Content-Security-Policy"];
    await route.fulfill({ response, headers });
  });
}

/** No-op unless E2E_STRIP_CSP=1 — keeps seeded suites nonce-compatible by default. */
export async function maybeStripCspHeaders(context: BrowserContext): Promise<void> {
  if (!shouldStripCsp()) return;
  await stripCspHeaders(context);
}
