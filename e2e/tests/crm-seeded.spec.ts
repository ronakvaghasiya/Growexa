import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Batch F — seeded empty tenant CRM walkthrough.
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

  const stuck = await page.evaluate((needle) => {
    const mainEl = document.getElementById("main");
    if (!mainEl) return "missing-main";
    const re = typeof needle === "string" ? null : new RegExp(needle.source, needle.flags);
    const match = (value: string) => (re ? re.test(value) : value.includes(String(needle)));
    const inMain = Array.from(mainEl.querySelectorAll("h1, h2, p, [role=status], a, li")).some((n) =>
      match(n.textContent || ""),
    );
    if (inMain) return null;
    const hidden = Array.from(document.querySelectorAll("[id^='S:']")).some((host) =>
      match(host.textContent || ""),
    );
    return hidden ? "stuck-in-S-segment" : null;
  }, typeof text === "string" ? text : { source: text.source, flags: text.flags });

  expect(stuck, "CRM content must render in #main, not stuck in #S:*").toBeNull();
}

test.describe("seeded CRM walkthrough", () => {
  test("create lead → pipeline → follow-up", async ({ page, baseURL }) => {
    const account = loadSeedTenant();
    test.skip(!account, "supabase/.env.seed or E2E_TEST_* required");
    test.skip(!baseURL, "dashboard baseURL required");

    const stamp = Date.now();
    const leadName = `Batch F Lead ${stamp}`;
    const followTitle = `Batch F follow-up ${stamp}`;
    const dueLocal = (() => {
      const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    })();

    await page.goto(`${baseURL}/login`, { waitUntil: "domcontentloaded" });
    await page.getByLabel(/email/i).fill(account!.email);
    await page.getByLabel(/password/i).fill(account!.password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/app(\/|$)/, { timeout: 45_000 });

    await page.goto(`${baseURL}/app/leads/new`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, "New lead");
    await page.locator("#full_name").fill(leadName);
    await page.locator("#email").fill(`batch-f-${stamp}@example.invalid`);
    await page.locator("#source").fill("e2e-batch-f");
    await page.locator("#next_action").fill(followTitle);
    await page.locator("#next_action_due_at").fill(dueLocal);
    const consent = page.locator("#consent");
    await expect(consent).toBeVisible({ timeout: 30_000 });
    await consent.check({ force: true });
    await page.getByRole("button", { name: /create lead/i }).click();

    await page.waitForURL(/\/app\/leads\/[0-9a-f-]{8,}/i, { timeout: 45_000 });
    await assertMainShows(page, leadName);

    await page.goto(`${baseURL}/app/pipeline`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, /Pipeline|New/i);
    await expect(page.locator("#main").getByText(leadName).first()).toBeVisible({
      timeout: 30_000,
    });

    const moveSelect = page.locator(`#main li:has-text("${leadName}") select`).first();
    await expect(moveSelect).toBeVisible({ timeout: 30_000 });
    await moveSelect.selectOption("contacted");
    await page.locator(`#main li:has-text("${leadName}")`).getByRole("button", { name: /move/i }).click();
    await page.waitForURL(/moved=1|\/app\/pipeline/, { timeout: 30_000 });
    await expect(page.locator("#main").getByText(leadName).first()).toBeVisible({
      timeout: 30_000,
    });

    await page.goto(`${baseURL}/app/follow-ups`, { waitUntil: "domcontentloaded" });
    await assertMainShows(page, /Follow-ups|Upcoming|Due today|Overdue/i);
    await expect(page.locator("#main").getByText(followTitle).first()).toBeVisible({
      timeout: 30_000,
    });
  });
});
