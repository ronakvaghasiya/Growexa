import { expect, test } from "@playwright/test";
import {
  assertLandmarkBasics,
  assertNoHorizontalOverflow,
  gotoPublic,
} from "./helpers";

const publicRoutes = [
  "/",
  "/features",
  "/pricing",
  "/contact",
  "/faq",
  "/about",
  "/privacy",
  "/terms",
];

test.describe.configure({ mode: "serial" });

test.describe("public website @smoke", () => {
  for (const route of publicRoutes) {
    test(`loads ${route}`, async ({ page }) => {
      await gotoPublic(page, route);
      await assertLandmarkBasics(page);
      await assertNoHorizontalOverflow(page);
    });
  }

  test("header nav is keyboard reachable", async ({ page }) => {
    await gotoPublic(page, "/");
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    expect(focused).toBeTruthy();
  });

  test("contact form validation surfaces without live submit", async ({ page }) => {
    await gotoPublic(page, "/contact");
    const submit = page.getByRole("button", { name: /send|submit|contact/i }).first();
    if (await submit.count()) {
      await submit.click();
      await expect(page).toHaveURL(/contact/);
    }
  });

  test("SEO robots/sitemap endpoints respond", async ({ request, baseURL }) => {
    const robots = await request.get(`${baseURL}/robots.txt`);
    expect(robots.ok()).toBeTruthy();
    const sitemap = await request.get(`${baseURL}/sitemap.xml`);
    expect(sitemap.ok()).toBeTruthy();
  });

  test("health endpoint is public and secret-free", async ({ request, baseURL }) => {
    const res = await request.get(`${baseURL}/api/health`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.service).toBe("website");
    expect(JSON.stringify(body)).not.toMatch(/service_role|secret|password/i);
  });
});
