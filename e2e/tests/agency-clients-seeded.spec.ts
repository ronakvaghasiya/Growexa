import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Batch I — seeded agency client link create → revoke.
 * Credentials from gitignored supabase/.env.seed (or E2E_TEST_*). Never logged.
 */

function loadSeedTenant(): { email: string; password: string } | null {
  const fromEnvEmail = process.env.E2E_TEST_EMAIL;
  const fromEnvPassword = process.env.E2E_TEST_PASSWORD;
  if (fromEnvEmail && fromEnvPassword) {
    return { email: fromEnvEmail, password: fromEnvPassword };
  }

  const seedPath = resolve(process.cwd(), "..", "supabase/.env.seed");
  if (!existsSync(seedPath)) return null;
  const map: Record<string, string> = {};
  for (const raw of readFileSync(seedPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    map[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  if (!map.SEED_TENANT_EMAIL || !map.SEED_TENANT_PASSWORD) return null;
  return { email: map.SEED_TENANT_EMAIL, password: map.SEED_TENANT_PASSWORD };
}

async function assertMainShows(page: Page, text: string | RegExp) {
  const main = page.locator("#main");
  await expect(main.getByText(text).first()).toBeVisible({ timeout: 60_000 });
}

test.describe("seeded agency client links", () => {
  test("create client link → revoke", async ({ page, baseURL }) => {
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    const stamp = Date.now();
    const clientName = `Batch I Client ${stamp}`;

    await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByLabel(/email/i).fill(account!.email);
    await page.getByLabel(/password/i).fill(account!.password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });

    await page.goto(`${baseURL}/app/clients`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, "Clients");

    const main = page.locator("#main");
    const gated = await main.getByText(/unavailable/i).count();
    test.skip(gated > 0, "agency clients gated or supabase unavailable");

    // Starter plan caps at 3 clients. Parallel agency seeded suites share one tenant and
    // can fill the quota — revoke leftovers so create stays verifiable.
    for (let i = 0; i < 6; i += 1) {
      const revokeBtn = main.getByRole("button", { name: /revoke/i }).first();
      if ((await revokeBtn.count()) === 0) break;
      await revokeBtn.click();
      await page.waitForURL(/revoked=1|\/app\/clients/, { timeout: 45_000 });
      await expect(main.getByText(/client link revoked/i)).toBeVisible({ timeout: 15_000 });
    }

    await expect(main.getByLabel(/display name/i)).toBeVisible({ timeout: 30_000 });
    await main.getByLabel(/display name/i).fill(clientName);
    await main.getByRole("button", { name: /create client link/i }).click();

    await page.waitForURL(/created=1|\/app\/clients/, { timeout: 45_000 });
    await expect(main.getByText(clientName).first()).toBeVisible({ timeout: 30_000 });
    await expect(main.getByText(/client link created/i)).toBeVisible({ timeout: 15_000 });

    const row = main.locator(`li:has-text("${clientName}")`);
    await expect(row.getByRole("button", { name: /revoke/i })).toBeVisible();
    await row.getByRole("button", { name: /revoke/i }).click();

    await page.waitForURL(/revoked=1|\/app\/clients/, { timeout: 45_000 });
    await expect(main.getByText(/client link revoked/i)).toBeVisible({ timeout: 15_000 });
    // Assert this client is gone — list may still have links from parallel seeded suites
    // sharing the same local tenant (not a product empty-state requirement).
    await expect(main.getByText(clientName)).toHaveCount(0);
  });

  test("unauthenticated API write fails closed", async ({ request, baseURL }) => {
    test.skip(!baseURL, "dashboard baseURL required");
    const res = await request.post(`${baseURL}/api/agency/clients`, {
      data: { displayName: "Should Fail" },
    });
    expect([401, 403, 503]).toContain(res.status());
    const body = await res.json();
    expect(body.ok).toBe(false);
  });
});
