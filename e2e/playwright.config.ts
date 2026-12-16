import { defineConfig, devices } from "@playwright/test";

const websiteUrl = process.env.E2E_WEBSITE_URL ?? "http://127.0.0.1:3000";
const dashboardUrl = process.env.E2E_DASHBOARD_URL ?? "http://127.0.0.1:3001";
const adminUrl = process.env.E2E_ADMIN_URL ?? "http://127.0.0.1:3002";
const startServers = process.env.E2E_START_SERVERS === "1";

/**
 * Secrets never land in traces: Playwright redacts common auth headers.
 * Deterministic accounts (when provisioned) come from env — never commit passwords.
 */
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 2 : 2,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: websiteUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
    extraHTTPHeaders: {
      // Marker only — no credentials
      "x-growexa-e2e": "1",
    },
  },
  projects: [
    {
      name: "website-chromium",
      use: { ...devices["Desktop Chrome"], baseURL: websiteUrl },
      testMatch: /website|a11y|perf|smoke/,
    },
    {
      name: "dashboard-chromium",
      use: { ...devices["Desktop Chrome"], baseURL: dashboardUrl },
      testMatch: /auth|dashboard|billing|automation|crm-seeded|agency-clients-seeded|agency-team-invites-seeded|agency-approvals-seeded|agency-tasks-seeded|agency-reports-seeded|agency-branding-seeded|agency-settings-seeded|adoption-seeded|support-seeded|agents-workflows-seeded|creator-brand-seeded/,
    },
    {
      name: "admin-chromium",
      use: { ...devices["Desktop Chrome"], baseURL: adminUrl },
      testMatch: /admin/,
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"], baseURL: websiteUrl },
      testMatch: /a11y|website/,
    },
  ],
  webServer: startServers
    ? [
        {
          command: "pnpm --filter @growexa/website start",
          url: `${websiteUrl}/api/health`,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
          cwd: "..",
        },
      ]
    : undefined,
});

export const e2eUrls = { websiteUrl, dashboardUrl, adminUrl };
