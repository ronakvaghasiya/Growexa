import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { maybeStripCspHeaders } from "./helpers/strip-csp";

/**
 * Batch N — seeded agency branding upsert.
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

async function loginAsSeedTenant(page: Page, baseURL: string, account: {
  email: string;
  password: string;
}) {
  await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
  const email = page.locator("#email");
  await expect(email).toBeVisible({ timeout: 30_000 });
  await email.fill(account.email);
  await page.locator("#password").fill(account.password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });
}

test.describe.configure({ mode: "serial" });

test.describe("seeded agency branding", () => {
  test.beforeEach(async ({ context }) => {
    // Batch O: nonce CSP is default; strip only with E2E_STRIP_CSP=1 fallback.
    await maybeStripCspHeaders(context);
  });

  test("save branding → reload persists", async ({ page, baseURL }) => {
    test.setTimeout(120_000);
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    const stamp = Date.now();
    const brandName = `Batch N Brand ${stamp}`;
    const logoPath = `agencies/batch-n/${stamp}/logo.png`;
    const primary = "#0B6E6A";
    const accent = "#3A4A5C";
    const disclosure = `Prepared by Growexa for ${brandName} review.`;

    await loginAsSeedTenant(page, baseURL!, account!);

    await page.goto(`${baseURL}/app/agency/branding`, {
      waitUntil: "domcontentloaded",
    });
    await assertMainShows(page, "Branding");

    const main = page.locator("#main");
    const gated = await main.getByText(/unavailable/i).count();
    test.skip(gated > 0, "agency branding gated or supabase unavailable");

    await expect(main.getByLabel(/brand display name/i)).toBeVisible({
      timeout: 30_000,
    });
    await main.getByLabel(/brand display name/i).fill(brandName);
    await main.getByLabel(/logo storage path/i).fill(logoPath);
    await main.getByLabel(/primary color/i).fill(primary);
    await main.getByLabel(/accent color/i).fill(accent);
    await main.locator("#disclosure_text").fill(disclosure);
    const whiteLabel = main.getByLabel(/enable white-label/i);
    if (!(await whiteLabel.isChecked())) {
      await whiteLabel.check();
    }
    await main.getByRole("button", { name: /save branding/i }).click();

    await page.waitForURL(/saved=1|\/app\/agency\/branding/, { timeout: 45_000 });
    await expect(main.getByRole("status")).toContainText(/branding saved/i, {
      timeout: 15_000,
    });
    await expect(main.getByText("Custom branding saved")).toBeVisible();
    await expect(main.getByLabel(/brand display name/i)).toHaveValue(brandName);
    await expect(main.getByLabel(/logo storage path/i)).toHaveValue(logoPath);
    await expect(main.getByLabel(/primary color/i)).toHaveValue(primary);
    await expect(main.getByLabel(/accent color/i)).toHaveValue(accent);
    await expect(main.locator("#disclosure_text")).toHaveValue(disclosure);
    await expect(main.getByLabel(/enable white-label/i)).toBeChecked();

    await page.reload({ waitUntil: "domcontentloaded" });
    await assertMainShows(page, "Branding");
    await expect(main.getByLabel(/brand display name/i)).toHaveValue(brandName, {
      timeout: 30_000,
    });
    await expect(main.getByLabel(/logo storage path/i)).toHaveValue(logoPath);
    await expect(main.getByText(/custom branding saved/i)).toBeVisible();

    // Authenticated API rejects remote logos (cookies from this page).
    const res = await page.request.put(`${baseURL}/api/agency/branding`, {
      data: {
        displayName: "Evil Remote",
        logoStoragePath: "https://evil.example/logo.png",
        primaryColor: "#112233",
        disclosureText: "Prepared by Growexa for test.",
        whiteLabelEnabled: false,
      },
    });
    expect([400, 403]).toContain(res.status());
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error).toMatch(/remote_logo|forbidden|invalid/);
  });

  test("unauthenticated API write fails closed", async ({ request, baseURL }) => {
    test.skip(!baseURL, "dashboard baseURL required");
    const res = await request.put(`${baseURL}/api/agency/branding`, {
      data: {
        logoStoragePath: "agencies/x/logo.png",
        primaryColor: "#112233",
        disclosureText: "Prepared by Growexa for test.",
        whiteLabelEnabled: false,
      },
    });
    expect([401, 403, 503]).toContain(res.status());
    const body = await res.json();
    expect(body.ok).toBe(false);
  });
});
