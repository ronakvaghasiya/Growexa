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

test.describe("seeded support tickets", () => {
  test("create ticket from Help Centre", async ({ page, baseURL }) => {
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByLabel(/email/i).fill(account!.email);
    await page.getByLabel(/password/i).fill(account!.password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });

    const welcome = page.getByRole("dialog", { name: /welcome/i });
    if (await welcome.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await page.getByRole("button", { name: /continue to workspace/i }).click();
    }

    await page.goto(`${baseURL}/app/help?tab=support`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /support tickets/i })).toBeVisible({
      timeout: 30_000,
    });

    const subject = `E2E support ${Date.now()}`;
    await page.getByLabel(/^subject$/i).fill(subject);
    await page.getByLabel(/^details$/i).fill("Seeded E2E support ticket — no secrets.");
    await page.getByRole("button", { name: /submit ticket/i }).click();
    await expect(page.getByText(/ticket submitted/i)).toBeVisible({ timeout: 15_000 });

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText(subject)).toBeVisible({ timeout: 15_000 });
  });
});
