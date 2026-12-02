import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Batch J — seeded agency team invite create → revoke.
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

test.describe("seeded agency team invitations", () => {
  test("create invitation → revoke", async ({ page, baseURL }) => {
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    const stamp = Date.now();
    const inviteEmail = `batch-j-${stamp}@example.com`;

    await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByLabel(/email/i).fill(account!.email);
    await page.getByLabel(/password/i).fill(account!.password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });

    await page.goto(`${baseURL}/app/agency/team`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, "Team");

    const main = page.locator("#main");
    const gated = await main.getByText(/unavailable/i).count();
    test.skip(gated > 0, "agency team gated or supabase unavailable");

    await expect(main.getByLabel(/^email$/i)).toBeVisible({ timeout: 30_000 });
    await main.getByLabel(/^email$/i).fill(inviteEmail);
    await main.getByLabel(/team role/i).selectOption("staff");
    await main.getByRole("button", { name: /create invitation/i }).click();

    await page.waitForURL(/created=1|\/app\/agency\/team/, { timeout: 45_000 });
    await expect(main.getByText(inviteEmail).first()).toBeVisible({ timeout: 30_000 });
    await expect(main.getByText(/invitation saved/i)).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText(/email delivery pending smtp/i)).toBeVisible();

    const row = main.locator(`li:has-text("${inviteEmail}")`);
    await expect(row.getByRole("button", { name: /revoke/i })).toBeVisible();
    await row.getByRole("button", { name: /revoke/i }).click();

    await page.waitForURL(/revoked=1|\/app\/agency\/team/, { timeout: 45_000 });
    await expect(main.getByText(/invitation revoked/i)).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText(inviteEmail)).toHaveCount(0);
    await expect(main.getByText(/no pending invitations/i)).toBeVisible({ timeout: 15_000 });
  });

  test("unauthenticated API write fails closed", async ({ request, baseURL }) => {
    test.skip(!baseURL, "dashboard baseURL required");
    const res = await request.post(`${baseURL}/api/agency/invitations`, {
      data: { email: "should-fail@example.com", teamRole: "staff" },
    });
    expect([401, 403, 503]).toContain(res.status());
    const body = await res.json();
    expect(body.ok).toBe(false);
  });
});
