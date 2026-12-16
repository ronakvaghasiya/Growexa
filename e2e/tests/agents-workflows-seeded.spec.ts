import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { supabaseE2eReady } from "./helpers";

/**
 * Seeded subset for AI agents / workflows / inbox / integrations.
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

async function loginAsSeedTenant(page: Page, baseURL: string | undefined) {
  const account = loadSeedTenant();
  test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
  test.skip(!baseURL, "dashboard baseURL required");

  await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
  await page.getByLabel(/email/i).fill(account!.email);
  await page.getByLabel(/password/i).fill(account!.password);
  await page.getByRole("button", { name: /sign in|log in|continue/i }).first().click();
  await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });
}

test.describe("agents workflows inbox integrations @seeded", () => {
  test.beforeEach(async ({ page, baseURL }) => {
    test.skip(!supabaseE2eReady(), "requires E2E_SUPABASE_READY=1");
    await loginAsSeedTenant(page, baseURL);
  });

  test("AI agents page loads with honest OpenAI gate copy", async ({ page, baseURL }) => {
    await page.goto(`${baseURL}/app/agents`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /AI Agents/i })).toBeVisible({
      timeout: 30_000,
    });
    const body = await page.locator("#main").innerText();
    expect(body).not.toMatch(/SCRUM|MVP sprint/i);
    expect(body.toLowerCase()).toMatch(/openai|agent|sales|support|onboarding/);
  });

  test("workflow templates page loads without n8n live claim", async ({ page, baseURL }) => {
    await page.goto(`${baseURL}/app/automation/templates`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /Workflow templates/i })).toBeVisible({
      timeout: 30_000,
    });
    const body = await page.locator("#main").innerText();
    expect(body.toLowerCase()).toMatch(/template|n8n|local|sim/);
    expect(body).not.toMatch(/live Meta send enabled/i);
  });

  test("simulated inbox never claims live customers", async ({ page, baseURL }) => {
    await page.goto(`${baseURL}/app/automation/inbox`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /inbox/i })).toBeVisible({
      timeout: 30_000,
    });
    const body = await page.locator("#main").innerText();
    expect(body).toMatch(/Simulated/i);
    expect(body).not.toMatch(/live Meta thread from customer/i);
  });

  test("integration centre shows fail-closed providers", async ({ page, baseURL }) => {
    await page.goto(`${baseURL}/app/integrations`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /Integration Centre/i })).toBeVisible({
      timeout: 30_000,
    });
    const body = await page.locator("#main").innerText();
    expect(body).toMatch(/OpenAI|Razorpay|WhatsApp|Instagram/i);
    expect(body.toLowerCase()).toMatch(/gated|not configured|pending|connected/);
  });
});
