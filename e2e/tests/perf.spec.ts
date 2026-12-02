import { expect, test } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

test.describe("route performance baselines", () => {
  test("records website home timing", async ({ page }) => {
    const started = Date.now();
    const res = await page.goto("/", { waitUntil: "domcontentloaded" });
    const ttfbMs = Date.now() - started;
    expect(res?.ok()).toBeTruthy();

    const metrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      return {
        domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
        transferSize: nav?.transferSize ?? null,
      };
    });

    const outDir = path.join(process.cwd(), "test-results");
    mkdirSync(outDir, { recursive: true });
    const record = {
      route: "/",
      ttfbMs,
      ...metrics,
      at: new Date().toISOString(),
      note: "Local/CI baseline — not a production SLA claim",
    };
    writeFileSync(path.join(outDir, "perf-home.json"), JSON.stringify(record, null, 2));

    // Soft budget for static marketing shell on localhost/CI runners
    expect(ttfbMs).toBeLessThan(15_000);
  });
});
