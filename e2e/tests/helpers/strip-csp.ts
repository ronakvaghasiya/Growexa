import type { BrowserContext } from "@playwright/test";

/**
 * Next App Router emits inline flight bootstrap scripts. Dashboard CSP is
 * script-src 'self' (no nonce yet), so headless Chromium blanks the page.
 * Strip CSP in the Playwright context only — does not change server headers.
 */
export async function stripCspHeaders(context: BrowserContext): Promise<void> {
  await context.route("**/*", async (route) => {
    const response = await route.fetch();
    const headers = { ...response.headers() };
    delete headers["content-security-policy"];
    delete headers["Content-Security-Policy"];
    await route.fulfill({ response, headers });
  });
}
