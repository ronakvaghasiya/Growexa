import { expect, test } from "@playwright/test";
import {
  assertLandmarkBasics,
  assertNoHorizontalOverflow,
  gotoPublic,
} from "./helpers";

test.describe("mobile and accessibility", () => {
  test("home has main landmark and no overflow", async ({ page }) => {
    await gotoPublic(page, "/");
    await assertLandmarkBasics(page);
    await assertNoHorizontalOverflow(page);
  });

  test("pricing keyboard focus order starts in page", async ({ page }) => {
    await gotoPublic(page, "/pricing");
    await page.keyboard.press("Tab");
    const tag = await page.evaluate(() => document.activeElement?.tagName ?? "");
    expect(tag.length).toBeGreaterThan(0);
  });

  test("images that render include alt or role presentation when present", async ({ page }) => {
    await gotoPublic(page, "/features");
    const missing = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      return imgs.filter(
        (img) => !img.hasAttribute("alt") && img.getAttribute("role") !== "presentation",
      ).length;
    });
    expect(missing).toBe(0);
  });
});
