import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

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

test.describe("seeded adoption — dashboard", () => {
  test("checklist, help centre, support honesty", async ({ page, baseURL }) => {
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByLabel(/email/i).fill(account!.email);
    await page.getByLabel(/password/i).fill(account!.password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });

    // Dismiss welcome if present
    const welcome = page.getByRole("dialog", { name: /welcome/i });
    if (await welcome.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await page.getByRole("button", { name: /continue to workspace/i }).click();
    }

    await expect(page.getByRole("heading", { name: /getting started/i })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(/real workspace actions only/i)).toBeVisible();

    // Tour controls present
    await expect(page.getByRole("button", { name: /start tour|replay tour/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^skip$/i })).toBeVisible();

    await page.goto(`${baseURL}/app/help`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /help centre/i })).toBeVisible({
      timeout: 30_000,
    });
    await page.getByRole("search").getByPlaceholder(/search/i).fill("checklist");
    await page.getByRole("button", { name: /^search$/i }).click();
    await expect(page.getByText(/getting started/i).first()).toBeVisible({ timeout: 15_000 });

    await page.goto(`${baseURL}/app/help?tab=support`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /support tickets/i })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("button", { name: /submit ticket/i })).toBeVisible();

    await page.goto(`${baseURL}/app/help?tab=assistant`, { waitUntil: "domcontentloaded" });
    // Either AI configured or honest Unavailable copy
    const main = page.locator("#main");
    await expect(main).toContainText(/docs-based assistant|AI help|Unavailable|Ask a question/i);
  });
});
