import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Batch K — seeded agency approval create → approve (or deny).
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

test.describe("seeded agency approvals", () => {
  test("create approval → approve", async ({ page, baseURL }) => {
    test.setTimeout(120_000);
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    const stamp = Date.now();
    const approvalTitle = `Batch K Creative ${stamp}`;

    await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByLabel(/email/i).fill(account!.email);
    await page.getByLabel(/password/i).fill(account!.password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });

    // Ensure an active client link exists (reuse when starter quota is full).
    await page.goto(`${baseURL}/app/clients`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, "Clients");
    const clientsMain = page.locator("#main");
    const clientsGated = await clientsMain.getByText(/unavailable/i).count();
    test.skip(clientsGated > 0, "agency clients gated or supabase unavailable");

    const atLimit = (await clientsMain.getByText(/client workspace limit reached/i).count()) > 0;
    const firstActive = clientsMain.getByRole("listitem").filter({ hasText: /active/i }).first();
    const hasActive = (await firstActive.count()) > 0;

    let clientName = "";
    if (hasActive) {
      const rowText = await firstActive.innerText();
      clientName = rowText.split(/\s+[0-9a-f-]{36}/i)[0]?.trim() ?? "";
    }

    if (!clientName && !atLimit) {
      clientName = `Batch K Client ${stamp}`;
      await expect(clientsMain.getByLabel(/display name/i)).toBeVisible({ timeout: 30_000 });
      await clientsMain.getByLabel(/display name/i).fill(clientName);
      await clientsMain.getByRole("button", { name: /create client link/i }).click();
      await page.waitForURL(/created=1|\/app\/clients/, { timeout: 45_000 });
      await expect(clientsMain.getByText(clientName).first()).toBeVisible({ timeout: 30_000 });
    }

    test.skip(!clientName, "no reusable client and plan client limit reached");

    await page.goto(`${baseURL}/app/agency/approvals`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, "Approvals");

    const main = page.locator("#main");
    const gated = await main.getByText(/unavailable/i).count();
    test.skip(gated > 0, "agency approvals gated or supabase unavailable");

    const clientSelect = main.locator("#client_organization_id");
    await expect(clientSelect).toBeVisible({ timeout: 30_000 });
    await clientSelect.selectOption({ label: clientName });
    await main.getByLabel(/^title$/i).fill(approvalTitle);
    await main.getByRole("button", { name: /create request/i }).click();

    await page.waitForURL(/created=1|\/app\/agency\/approvals/, { timeout: 45_000 });
    await expect(main.getByText(approvalTitle).first()).toBeVisible({ timeout: 30_000 });
    await expect(main.getByText(/approval request created/i)).toBeVisible({ timeout: 15_000 });

    const row = main.locator(`li:has-text("${approvalTitle}")`);
    await expect(row.getByRole("button", { name: /^approve$/i })).toBeVisible();
    await row.getByRole("button", { name: /^approve$/i }).click();

    await page.waitForURL(/decided=1|\/app\/agency\/approvals/, { timeout: 45_000 });
    await expect(main.getByText(/decision recorded/i)).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText(/no pending approvals/i)).toBeVisible({ timeout: 15_000 });
    await expect(main.getByText(approvalTitle).first()).toBeVisible();
    await expect(main.getByText(/^approved$/i).first()).toBeVisible();
  });

  test("unauthenticated API write fails closed", async ({ request, baseURL }) => {
    test.skip(!baseURL, "dashboard baseURL required");
    const res = await request.post(`${baseURL}/api/agency/approvals`, {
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
