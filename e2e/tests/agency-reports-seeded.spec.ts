import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Batch M — seeded agency report create → publish → archive.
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

test.describe("seeded agency reports", () => {
  test("create draft → publish → archive", async ({ page, baseURL }) => {
    test.setTimeout(120_000);
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    const stamp = Date.now();
    const clientName = `Batch M Client ${stamp}`;
    const reportTitle = `Batch M Report ${stamp}`;

    await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByLabel(/email/i).fill(account!.email);
    await page.getByLabel(/password/i).fill(account!.password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });

    await page.goto(`${baseURL}/app/clients`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, "Clients");
    const clientsMain = page.locator("#main");
    const clientsGated = await clientsMain.getByText(/unavailable/i).count();
    test.skip(clientsGated > 0, "agency clients gated or supabase unavailable");

    await expect(clientsMain.getByLabel(/display name/i)).toBeVisible({ timeout: 30_000 });
    await clientsMain.getByLabel(/display name/i).fill(clientName);
    await clientsMain.getByRole("button", { name: /create client link/i }).click();
    await page.waitForURL(/created=1|\/app\/clients/, { timeout: 45_000 });
    await expect(clientsMain.getByText(clientName).first()).toBeVisible({ timeout: 30_000 });

    await page.goto(`${baseURL}/app/agency/reports`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, "Client reports");

    const main = page.locator("#main");
    const gated = await main.getByText(/unavailable/i).count();
    test.skip(gated > 0, "agency reports gated or supabase unavailable");

    const clientSelect = main.locator("#client_organization_id");
    await expect(clientSelect).toBeVisible({ timeout: 30_000 });
    await clientSelect.selectOption({ label: clientName });
    await main.getByLabel(/^title$/i).fill(reportTitle);
    await main.locator("#source_label").selectOption("self_reported");
    await main.getByRole("button", { name: /create draft/i }).click();

    await page.waitForURL(/created=1|\/app\/agency\/reports/, { timeout: 45_000 });
    await expect(main.getByText(reportTitle).first()).toBeVisible({ timeout: 30_000 });
    await expect(main.getByText(/report draft saved/i)).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText(/no metrics/i).first()).toBeVisible();

    const row = main.locator(`li:has-text("${reportTitle}")`);
    await expect(row.getByRole("button", { name: /^publish$/i })).toBeVisible();
    await row.getByRole("button", { name: /^publish$/i }).click();

    await page.waitForURL(/updated=1|\/app\/agency\/reports/, { timeout: 45_000 });
    await expect(main.getByText(/report status updated/i)).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText(reportTitle).first()).toBeVisible();

    const published = main.locator(`li:has-text("${reportTitle}")`);
    await expect(published.getByRole("button", { name: /^archive$/i })).toBeVisible();
    await published.getByRole("button", { name: /^archive$/i }).click();

    await page.waitForURL(/updated=1|\/app\/agency\/reports/, { timeout: 45_000 });
    await expect(main.getByText(/report status updated/i)).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText(reportTitle).first()).toBeVisible();
    await expect(main.getByText(/^archived$/i).first()).toBeVisible();
  });

  test("unauthenticated API write fails closed", async ({ request, baseURL }) => {
    test.skip(!baseURL, "dashboard baseURL required");
    const res = await request.post(`${baseURL}/api/agency/reports`, {
      data: {
        title: "Should Fail",
        sourceLabel: "self_reported",
        clientOrganizationId: "00000000-0000-0000-0000-000000000000",
      },
    });
    expect([401, 403, 503]).toContain(res.status());
    const body = await res.json();
    expect(body.ok).toBe(false);
  });
});
