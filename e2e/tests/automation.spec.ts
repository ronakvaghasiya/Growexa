import { test } from "@playwright/test";
import { supabaseE2eReady } from "./helpers";

/**
 * Browser smoke for automation surfaces. Contract coverage for duplicate events,
 * retries, and consent lives in unit/integration tests (mocked providers).
 */
test.describe("automation workflows", () => {
  test("CRM automation routes gated without live providers", async ({ page }) => {
    test.skip(!supabaseE2eReady(), "automation UI behind auth (needs E2E_SUPABASE_READY)");
    await page.goto("/app/leads");
  });
});
