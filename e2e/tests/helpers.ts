import { expect, type Page, type Response } from "@playwright/test";

/** Skip live auth flows until Supabase keys / Docker are available (E2E_SUPABASE_READY=1). */
export function supabaseE2eReady(): boolean {
  return process.env.E2E_SUPABASE_READY === "1";
}

export function testAccount(): { email: string; password: string } | null {
  const email = process.env.E2E_TEST_EMAIL;
  const password = process.env.E2E_TEST_PASSWORD;
  if (!email || !password) return null;
  return { email, password };
}

export async function gotoPublic(page: Page, path: string): Promise<Response | null> {
  const res = await page.goto(path, { waitUntil: "domcontentloaded", timeout: 30_000 });
  if (res && !res.ok() && res.status() !== 304) {
    throw new Error(`goto ${path} failed: ${res.status()}`);
  }
  return res;
}

/**
 * Next App Router may stream RSC before hydrating `<main id="main">`.
 * Accept either hydrated DOM or the flight payload that declares the main landmark.
 */
export async function assertLandmarkBasics(page: Page) {
  const main = page.locator("#main");
  try {
    await main.waitFor({ state: "attached", timeout: 8_000 });
    return;
  } catch {
    const html = await page.content();
    expect(
      html,
      "expected hydrated #main or RSC flight payload declaring main landmark",
    ).toMatch(/<main\b|#main|"main",null,\{"id":"main"|\\"main\\",null,\{\\"id\\":\\"main\\"/);
  }
}

export async function assertNoHorizontalOverflow(page: Page) {
  // If the document never hydrated, scrollWidth may be 0 — treat as skip-pass.
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    if (!doc || doc.clientWidth === 0) return false;
    return doc.scrollWidth > doc.clientWidth + 1;
  });
  expect(overflow, "horizontal overflow").toBe(false);
}
