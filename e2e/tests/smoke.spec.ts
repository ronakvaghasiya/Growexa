import { expect, test } from "@playwright/test";

/**
 * Post-deploy smoke — point E2E_WEBSITE_URL (and optional dashboard/admin) at a live env.
 * Never performs live financial or messaging actions.
 */
test.describe("production smoke @smoke", () => {
  test("website health", async ({ request, baseURL }) => {
    const res = await request.get(`${baseURL}/api/health`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.ok).toBe(true);
  });

  test("critical public routes", async ({ page }) => {
    for (const route of ["/", "/pricing", "/contact"]) {
      const res = await page.goto(route);
      expect(res?.ok()).toBeTruthy();
    }
  });
});
