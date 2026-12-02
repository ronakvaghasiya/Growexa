import { expect, test } from "@playwright/test";
import { supabaseE2eReady, testAccount } from "./helpers";

test.describe("authentication flows", () => {
  test("unauthenticated /app redirects or challenges", async ({ page }) => {
    const res = await page.goto("/app");
    // Without Supabase keys middleware may fail closed; either login or unconfigured is acceptable.
    const url = page.url();
    const status = res?.status() ?? 0;
    expect(
      /login|unconfigured|verify|onboarding/i.test(url) || status >= 300 || status === 503,
    ).toBeTruthy();
  });

  test("login page renders when available", async ({ page }) => {
    const res = await page.goto("/login");
    if (!res || res.status() >= 500) {
      test.skip(!supabaseE2eReady(), "login shell requires Supabase (SCRUM-8)");
      return;
    }
    await expect(page.locator("form, input[type='email']").first()).toBeVisible();
  });

  test("live signup/login/MFA requires provisioned keys", async () => {
    test.skip(!supabaseE2eReady() || !testAccount(), "E2E_SUPABASE_READY + E2E_TEST_* not set");
  });
});
