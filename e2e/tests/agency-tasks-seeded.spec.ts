import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Batch L — seeded agency task create → start → complete.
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

test.describe("seeded agency tasks", () => {
  test("create task → start → complete", async ({ page, baseURL }) => {
    test.setTimeout(120_000);
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    const stamp = Date.now();
    const clientName = `Batch L Client ${stamp}`;
    const taskTitle = `Batch L Task ${stamp}`;

    await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByLabel(/email/i).fill(account!.email);
    await page.getByLabel(/password/i).fill(account!.password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });

    // Ensure an active client link exists for the task.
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

    await page.goto(`${baseURL}/app/agency/tasks`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, "Tasks");

    const main = page.locator("#main");
    const gated = await main.getByText(/unavailable/i).count();
    test.skip(gated > 0, "agency tasks gated or supabase unavailable");

    const clientSelect = main.locator("#client_organization_id");
    await expect(clientSelect).toBeVisible({ timeout: 30_000 });
    await clientSelect.selectOption({ label: clientName });
    await main.getByLabel(/^title$/i).fill(taskTitle);
    await main.getByRole("button", { name: /create task/i }).click();

    await page.waitForURL(/created=1|\/app\/agency\/tasks/, { timeout: 45_000 });
    await expect(main.getByText(taskTitle).first()).toBeVisible({ timeout: 30_000 });
    await expect(main.getByText(/task created/i)).toBeVisible({ timeout: 15_000 });

    const row = main.locator(`li:has-text("${taskTitle}")`);
    await expect(row.getByRole("button", { name: /^start$/i })).toBeVisible();
    await row.getByRole("button", { name: /^start$/i }).click();

    await page.waitForURL(/updated=1|\/app\/agency\/tasks/, { timeout: 45_000 });
    await expect(main.getByText(/task status updated/i)).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText(taskTitle).first()).toBeVisible();

    const started = main.locator(`li:has-text("${taskTitle}")`);
    await expect(started.getByRole("button", { name: /^complete$/i })).toBeVisible();
    await started.getByRole("button", { name: /^complete$/i }).click();

    await page.waitForURL(/updated=1|\/app\/agency\/tasks/, { timeout: 45_000 });
    await expect(main.getByText(/task status updated/i)).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText(taskTitle).first()).toBeVisible();
    await expect(main.getByText(/^done$/i).first()).toBeVisible();
  });

  test("unauthenticated API write fails closed", async ({ request, baseURL }) => {
    test.skip(!baseURL, "dashboard baseURL required");
    const res = await request.post(`${baseURL}/api/agency/tasks`, {
      data: {
        title: "Should Fail",
        clientOrganizationId: "00000000-0000-0000-0000-000000000000",
      },
    });
    expect([401, 403, 503]).toContain(res.status());
    const body = await res.json();
    expect(body.ok).toBe(false);
  });
});
