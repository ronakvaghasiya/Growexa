import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { supabaseE2eReady } from "./helpers";

function loadSeedMap(): Record<string, string> {
  const seedPath = resolve(process.cwd(), "..", "supabase/.env.seed");
  if (!existsSync(seedPath)) return {};
  const map: Record<string, string> = {};
  for (const raw of readFileSync(seedPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    map[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return map;
}

async function dismissWelcomeIfPresent(page: Page) {
  const continueBtn = page.getByRole("button", { name: /continue to workspace/i });
  if (await continueBtn.isVisible({ timeout: 4_000 }).catch(() => false)) {
    await continueBtn.click();
    await expect(continueBtn).toBeHidden({ timeout: 15_000 });
    return;
  }
  const dismiss = page.getByRole("button", { name: /dismiss welcome/i });
  if (await dismiss.isVisible({ timeout: 500 }).catch(() => false)) {
    await dismiss.click();
  }
}

async function login(page: Page, baseURL: string | undefined, email: string, password: string) {
  test.skip(!baseURL, "dashboard baseURL required");
  await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign in|log in|continue/i }).first().click();
  await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });
  await dismissWelcomeIfPresent(page);
}

test.describe("creator + brand seeded journeys @seeded", () => {
  test.beforeEach(() => {
    test.skip(!supabaseE2eReady(), "requires E2E_SUPABASE_READY=1");
  });

  test("creator tools invoice draft persists locally", async ({ page, baseURL }) => {
    const seed = loadSeedMap();
    const email = seed.SEED_CREATOR_EMAIL;
    const password = seed.SEED_CREATOR_PASSWORD;
    test.skip(!email || !password, "SEED_CREATOR_* required — run pnpm seed:local");

    await login(page, baseURL, email, password);
    await page.goto(`${baseURL}/app/creator/tools/invoices`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /creator invoices/i })).toBeVisible({
      timeout: 30_000,
    });

    const invoiceNumber = `E2E-${Date.now()}`;
    await page.locator('input[name="invoiceNumber"]').fill(invoiceNumber);
    await page.locator('input[name="clientName"]').fill("Local Brand Co");
    await page.locator('input[name="lineDescription"]').fill("Reel deliverable draft");
    await page.locator('input[name="quantity"]').fill("1");
    await page.locator('input[name="unitInr"]').fill("5000");
    await page.getByRole("button", { name: /save draft invoice/i }).click();
    await expect(page.getByText(/invoice draft saved/i)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(invoiceNumber)).toBeVisible({ timeout: 15_000 });
  });

  test("brand overview and campaign list load with honest gates", async ({ page, baseURL }) => {
    const seed = loadSeedMap();
    const email = seed.SEED_BRAND_EMAIL;
    const password = seed.SEED_BRAND_PASSWORD;
    test.skip(!email || !password, "SEED_BRAND_* required — run pnpm seed:local");

    await login(page, baseURL, email, password);
    await expect(page).toHaveURL(/\/app\/brand/, { timeout: 45_000 });
    await expect(page.getByRole("heading", { name: /brand overview/i })).toBeVisible({
      timeout: 30_000,
    });
    const body = await page.locator("#main").innerText();
    expect(body.toLowerCase()).toMatch(/campaign|marketplace|regional/);
    expect(body).not.toMatch(/live Meta send enabled/i);

    await page.goto(`${baseURL}/app/brand/campaigns`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Campaigns", exact: true })).toBeVisible({
      timeout: 30_000,
    });
    const campaignsBody = await page.locator("#main").innerText();
    expect(campaignsBody.toLowerCase()).toMatch(/not commercially live|no campaigns|local/);
  });

  test("brand campaign local draft persists under localCatalogWrites", async ({ page, baseURL }) => {
    const seed = loadSeedMap();
    const email = seed.SEED_BRAND_EMAIL;
    const password = seed.SEED_BRAND_PASSWORD;
    test.skip(!email || !password, "SEED_BRAND_* required — run pnpm seed:local");

    await login(page, baseURL, email, password);
    await page.goto(`${baseURL}/app/brand/campaigns/new`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /create campaign/i })).toBeVisible({
      timeout: 30_000,
    });
    const name = `E2E Campaign ${Date.now()}`;
    await page.locator('input[name="name"]').fill(name);
    await page.locator('textarea[name="objective"]').fill("Local draft awareness test");
    await page.locator('input[name="channels"]').fill("instagram");
    await page.getByRole("button", { name: /save draft/i }).click();
    await page.waitForURL(/\/app\/brand\/campaigns\?created=1/, { timeout: 30_000 });
    await expect(page.getByText(/campaign draft saved locally/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(name)).toBeVisible({ timeout: 15_000 });
  });

  test("creator rate calculator page is interactive locally", async ({ page, baseURL }) => {
    const seed = loadSeedMap();
    const email = seed.SEED_CREATOR_EMAIL;
    const password = seed.SEED_CREATOR_PASSWORD;
    test.skip(!email || !password, "SEED_CREATOR_* required — run pnpm seed:local");

    await login(page, baseURL, email, password);
    await page.goto(`${baseURL}/app/creator/tools/rate-calculator`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { name: /rate/i })).toBeVisible({ timeout: 30_000 });
    const body = await page.locator("#main").innerText();
    expect(body.toLowerCase()).toMatch(/rate|estimate|follower|engagement/);
  });

  test("creator wallet + referral + contract draft persist locally", async ({ page, baseURL }) => {
    const seed = loadSeedMap();
    const email = seed.SEED_CREATOR_EMAIL;
    const password = seed.SEED_CREATOR_PASSWORD;
    test.skip(!email || !password, "SEED_CREATOR_* required — run pnpm seed:local");

    await login(page, baseURL, email, password);

    await page.goto(`${baseURL}/app/creator/earnings`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /earnings/i })).toBeVisible({ timeout: 30_000 });
    const createWallet = page.getByRole("button", { name: /create wallet account/i });
    if (await createWallet.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await createWallet.click();
      await expect(page.getByText(/wallet account created|account [0-9a-f]{8}/i)).toBeVisible({
        timeout: 20_000,
      });
    } else {
      await expect(page.getByText(/account [0-9a-f]{8}/i)).toBeVisible({ timeout: 15_000 });
    }

    await page.goto(`${baseURL}/app/creator/tools/referrals`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /referral/i })).toBeVisible({ timeout: 30_000 });
    const gen = page.getByRole("button", { name: /generate referral code/i });
    if (await gen.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await gen.click();
      await expect(page.getByText(/referral code created|GX-/i)).toBeVisible({ timeout: 20_000 });
    }
    await expect(page.locator("#main").getByText(/GX-[A-Z0-9-]+/)).toBeVisible({ timeout: 15_000 });

    const stamp = Date.now();
    const title = `E2E Contract ${stamp}`;
    await page.goto(`${baseURL}/app/creator/tools/contracts`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /collaboration contracts/i })).toBeVisible({
      timeout: 30_000,
    });
    await page.getByLabel(/^title$/i).fill(title);
    await page.getByLabel(/counterparty/i).fill("E2E Brand Co");
    await page.getByRole("button", { name: /save draft contract/i }).click();
    await expect(page.getByText(/contract draft saved/i)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(title)).toBeVisible({ timeout: 15_000 });
  });
});
