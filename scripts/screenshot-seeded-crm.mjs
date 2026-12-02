#!/usr/bin/env node
/**
 * Local-only: login as seeded tenant and capture CRM/agency empty-state screenshots.
 * Reads supabase/.env.seed — never prints passwords.
 *
 * Note: Next.js App Router may leave the resolved RSC segment in a hidden #S:* node
 * while #main still shows loading.tsx. This script relocates that segment for capture
 * so docs show the real empty tenant UI (no fabricated metrics).
 *
 * Usage: node ./scripts/screenshot-seeded-crm.mjs
 */

import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(resolve(ROOT, "e2e/package.json"));
const { chromium } = require("@playwright/test");

const SEED_ENV_PATH = resolve(ROOT, "supabase/.env.seed");
const OUT_DIR = resolve(ROOT, "docs/assets/batch-e");
const DASHBOARD_URL = (process.env.DASHBOARD_URL || "http://127.0.0.1:3001").replace(/\/$/, "");

function loadEnvFile(path) {
  if (!existsSync(path)) throw new Error(`Missing ${path}`);
  const out = {};
  for (const raw of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return out;
}

async function revealStreamedMain(page, readyText) {
  await page.waitForFunction(
    (text) => {
      const nodes = [...document.querySelectorAll("h1, h2, [role=status]")];
      return nodes.some((n) => (n.textContent || "").includes(text));
    },
    readyText,
    { timeout: 60000 },
  );

  await page.evaluate((text) => {
    const main = document.getElementById("main");
    if (!main) return;
    const match = [...document.querySelectorAll("h1, h2, [role=status]")].find((n) =>
      (n.textContent || "").includes(text),
    );
    const host = match?.closest("[id^='S:']") || match?.closest(".space-y-6");
    if (!host) return;
    if (main.contains(host)) {
      host.style.display = "block";
      host.style.visibility = "visible";
      return;
    }
    main.innerHTML = "";
    host.style.display = "block";
    host.style.visibility = "visible";
    host.style.position = "static";
    host.style.height = "auto";
    host.style.opacity = "1";
    main.appendChild(host);
  }, readyText);

  await page.getByText(readyText).first().waitFor({ state: "visible", timeout: 10000 });
}

async function main() {
  const env = loadEnvFile(SEED_ENV_PATH);
  const email = env.SEED_TENANT_EMAIL;
  const password = env.SEED_TENANT_PASSWORD;
  if (!email || !password) throw new Error("SEED_TENANT_EMAIL / SEED_TENANT_PASSWORD required");

  mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  await page.goto(`${DASHBOARD_URL}/login`, { waitUntil: "networkidle" });
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/app(\/|$)/, { timeout: 45000 });

  const shots = [
    ["/app/leads", "crm-leads-empty.png", "No leads yet"],
    ["/app/pipeline", "crm-pipeline-empty.png", "No open leads"],
    ["/app/agency/dashboard", "agency-dashboard-empty.png", "No authorized clients"],
    ["/app/agency/team", "agency-team-empty.png", "No pending invitations"],
  ];

  for (const [path, file, readyText] of shots) {
    await page.goto(`${DASHBOARD_URL}${path}`, { waitUntil: "networkidle", timeout: 60000 });
    await revealStreamedMain(page, readyText);
    await page.screenshot({ path: resolve(OUT_DIR, file), fullPage: true });
    console.log(`wrote docs/assets/batch-e/${file}`);
  }

  await browser.close();
  console.log(
    "Auth'd CRM/agency screenshots complete (empty tenant; Suspense reveal used for capture).",
  );
}

main().catch((err) => {
  console.error("screenshot-seeded-crm failed:", err?.message || err);
  process.exitCode = 1;
});
