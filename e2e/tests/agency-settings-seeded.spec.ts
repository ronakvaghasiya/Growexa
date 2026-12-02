import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { maybeStripCspHeaders } from "./helpers/strip-csp";

/**
 * Batch 5 — seeded agency workspace settings upsert.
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

async function loginAsSeedTenant(
  page: Page,
  baseURL: string,
  account: { email: string; password: string },
) {
  await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
  const email = page.locator("#email");
  await expect(email).toBeVisible({ timeout: 30_000 });
  await email.fill(account.email);
  await page.locator("#password").fill(account.password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });
}

test.describe.configure({ mode: "serial" });

test.describe("seeded agency settings", () => {
  test.beforeEach(async ({ context }) => {
    await maybeStripCspHeaders(context);
  });

  test("save workspace settings → reload persists", async ({ page, baseURL }) => {
    test.setTimeout(120_000);
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    const stamp = Date.now();
    const displayName = `Batch 5 Agency ${stamp}`;
    const notes = `Internal notes ${stamp}`;

    await loginAsSeedTenant(page, baseURL!, account!);

    await page.goto(`${baseURL}/app/agency/settings`, {
      waitUntil: "domcontentloaded",
    });
    await assertMainShows(page, "Agency settings");

    const main = page.locator("#main");
    const gated = await main.getByText(/unavailable/i).count();
    test.skip(gated > 0, "agency settings gated or supabase unavailable");

    await expect(main.getByLabel(/display name/i)).toBeVisible({ timeout: 30_000 });
    await main.getByLabel(/display name/i).fill(displayName);
    await main.locator("#timezone").selectOption("Asia/Kolkata");
    await main.locator("#notes").fill(notes);
    await main.getByRole("button", { name: /save settings/i }).click();

    await page.waitForURL(/saved=1|\/app\/agency\/settings/, { timeout: 45_000 });
    await expect(main.getByRole("status")).toContainText(/settings saved/i, {
      timeout: 15_000,
    });
    await expect(main.getByText("Custom settings saved")).toBeVisible();
    await expect(main.getByLabel(/display name/i)).toHaveValue(displayName);
    await expect(main.locator("#notes")).toHaveValue(notes);

    await page.reload({ waitUntil: "domcontentloaded" });
    await assertMainShows(page, "Agency settings");
    await expect(main.getByLabel(/display name/i)).toHaveValue(displayName, {
      timeout: 30_000,
    });
    await expect(main.locator("#notes")).toHaveValue(notes);
    await expect(main.getByText(/custom settings saved/i)).toBeVisible();

    const res = await page.request.put(`${baseURL}/api/agency/settings`, {
      data: {
        displayName: "Bad TZ",
        timezone: "not-a-zone",
        notes: "",
      },
    });
    expect([400, 403]).toContain(res.status());
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error).toMatch(/invalid_timezone|forbidden|invalid/);
  });

  test("unauthenticated API write fails closed", async ({ request, baseURL }) => {
    test.skip(!baseURL, "dashboard baseURL required");
    const res = await request.put(`${baseURL}/api/agency/settings`, {
      data: {
        displayName: "Nope",
        timezone: "Asia/Kolkata",
        notes: "",
      },
    });
    expect([401, 403, 503]).toContain(res.status());
    const body = await res.json();
    expect(body.ok).toBe(false);
  });
});
