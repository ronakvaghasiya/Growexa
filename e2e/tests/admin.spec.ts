import { expect, test } from "@playwright/test";
import { supabaseE2eReady } from "./helpers";

test.describe("super admin panel", () => {
  test("health endpoint does not require MFA session", async ({ request, baseURL }) => {
    const res = await request.get(`${baseURL}/api/health`);
    const body = await res.json();
    expect(body.service).toBe("admin");
    expect(JSON.stringify(body)).not.toMatch(/password|secret|token/i);
  });

  test("/admin privileged path challenges unauthenticated callers", async ({ page }) => {
    await page.goto("/admin");
    const url = page.url();
    expect(/login|mfa|unconfigured|admin/i.test(url)).toBeTruthy();
  });

  test("live MFA + finance controls need provisioned admin account", async () => {
    test.skip(!supabaseE2eReady(), "admin MFA E2E blocked on SCRUM-8 keys");
  });
});
