import { expect, test } from "@playwright/test";
import { supabaseE2eReady } from "./helpers";

test.describe("payment and subscription flows", () => {
  test("no live charges from E2E harness", async () => {
    expect(process.env.GROWEXA_PAYMENTS_LIVE ?? "").not.toBe("true");
    expect(process.env.RAZORPAY_MODE ?? "test").not.toBe("live");
  });

  test("billing UI requires auth + sandbox keys", async ({ page }) => {
    test.skip(!supabaseE2eReady(), "billing UI behind auth; webhook contracts covered in unit tests");
    await page.goto("/app/billing");
  });
});
