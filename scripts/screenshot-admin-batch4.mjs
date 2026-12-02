#!/usr/bin/env node
/**
 * Local-only Batch 4 admin screenshots (AAL2 via ephemeral MFA like Batch G).
 * Output: docs/assets/commercial-batch-4/
 * Never prints TOTP secrets.
 *
 * Usage: node ./scripts/screenshot-admin-batch4.mjs
 * Prereq: local Supabase + admin on ADMIN_URL (default :3002). Avoid concurrent build+dev.
 */

import { createHmac } from "node:crypto";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(resolve(ROOT, "e2e/package.json"));
const { chromium } = require("@playwright/test");

const SEED_ENV_PATH = resolve(ROOT, "supabase/.env.seed");
const ADMIN_ENV_PATH = resolve(ROOT, "apps/admin/.env.local");
const OUT_DIR = resolve(ROOT, "docs/assets/commercial-batch-4");
const ADMIN_URL = (process.env.ADMIN_URL || "http://127.0.0.1:3002").replace(/\/$/, "");

function loadEnvFile(path) {
  if (!existsSync(path)) throw new Error(`Missing ${path}`);
  const out = {};
  for (const raw of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[line.slice(0, eq).trim()] = value;
  }
  return out;
}

function base32Decode(input) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = input.replace(/=+$/g, "").toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const char of cleaned) {
    const val = alphabet.indexOf(char);
    if (val < 0) throw new Error("Invalid base32");
    bits += val.toString(2).padStart(5, "0");
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function totpCode(secretBase32, stepSeconds = 30, digits = 6) {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(Date.now() / 1000 / stepSeconds);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter & 0xffffffff, 4);
  const hmac = createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 10 ** digits).padStart(digits, "0");
}

async function findUserIdByEmail(baseUrl, serviceRole, email) {
  const res = await fetch(`${baseUrl}/auth/v1/admin/users?page=1&per_page=200`, {
    headers: {
      apikey: serviceRole,
      Authorization: `Bearer ${serviceRole}`,
    },
  });
  if (!res.ok) throw new Error(`Admin list users failed: ${res.status}`);
  const body = await res.json();
  const users = body?.users ?? [];
  const user = users.find((u) => (u.email ?? "").toLowerCase() === email.toLowerCase());
  return user?.id ?? null;
}

async function adminDeleteAllFactors(baseUrl, serviceRole, userId) {
  const listRes = await fetch(`${baseUrl}/auth/v1/admin/users/${userId}/factors`, {
    headers: {
      apikey: serviceRole,
      Authorization: `Bearer ${serviceRole}`,
    },
  });
  if (!listRes.ok) return { ok: false, reason: `list_factors_${listRes.status}` };
  const factors = await listRes.json();
  const list = Array.isArray(factors) ? factors : (factors?.factors ?? []);
  for (const factor of list) {
    const id = factor?.id;
    if (!id) continue;
    const del = await fetch(`${baseUrl}/auth/v1/admin/users/${userId}/factors/${id}`, {
      method: "DELETE",
      headers: {
        apikey: serviceRole,
        Authorization: `Bearer ${serviceRole}`,
      },
    });
    if (!del.ok && del.status !== 404) {
      return { ok: false, reason: `delete_factor_${del.status}` };
    }
  }
  return { ok: true };
}

async function main() {
  const seed = loadEnvFile(SEED_ENV_PATH);
  const adminEnv = loadEnvFile(ADMIN_ENV_PATH);
  const email = seed.SEED_OPERATOR_EMAIL;
  const password = seed.SEED_OPERATOR_PASSWORD;
  const url = (seed.SEED_SUPABASE_URL || adminEnv.NEXT_PUBLIC_SUPABASE_URL || "").replace(
    /\/$/,
    "",
  );
  const serviceRole =
    seed.SEED_SUPABASE_SERVICE_ROLE_KEY ||
    seed.SUPABASE_SERVICE_ROLE_KEY ||
    adminEnv.SUPABASE_SERVICE_ROLE_KEY;

  if (!email || !password) throw new Error("SEED_OPERATOR_EMAIL / SEED_OPERATOR_PASSWORD required");
  if (!url) throw new Error("Supabase URL missing");
  if (!serviceRole) throw new Error("Service role key required for MFA factor cleanup");

  mkdirSync(OUT_DIR, { recursive: true });

  const operatorUserId = await findUserIdByEmail(url, serviceRole, email);
  if (!operatorUserId) throw new Error("Seed operator user not found — run pnpm seed:local");

  await adminDeleteAllFactors(url, serviceRole, operatorUserId);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let reachedAal2 = false;

  try {
    function pathnameOf(url) {
      try {
        return new URL(url).pathname;
      } catch {
        return "";
      }
    }

    await page.goto(`${ADMIN_URL}/login`, { waitUntil: "networkidle", timeout: 60000 });
    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole("button", { name: /sign in/i }).click();
    // Login may land on /admin while still AAL1 (layout redirect content quirk).
    // Always settle on /mfa for enroll/verify — server actions are reliable there.
    await page.waitForTimeout(500);
    await page.goto(`${ADMIN_URL}/mfa`, { waitUntil: "networkidle", timeout: 60000 });

    if ((await page.getByRole("heading", { name: /^overview$/i }).count()) > 0) {
      reachedAal2 = true;
      console.log("Operator already at AAL2; capturing shells (no enroll).");
    } else {
      const cancelBtn = page.getByRole("button", { name: /cancel incomplete enrollment/i });
      if (await cancelBtn.count()) {
        await cancelBtn.click();
        await page.getByRole("button", { name: /start totp enrollment/i }).waitFor({
          state: "visible",
          timeout: 30000,
        });
      }

      if ((await page.getByRole("button", { name: /verify and continue/i }).count()) > 0) {
        throw new Error(
          "Verified MFA factor present after cleanup — remove factors manually and retry",
        );
      }

      await page.getByRole("button", { name: /start totp enrollment/i }).click();
      const secretLocator = page.locator('[data-testid="mfa-manual-secret"]');
      await secretLocator.waitFor({ state: "visible", timeout: 30000 });
      const secret = (await secretLocator.innerText()).trim();
      if (!secret || secret.length < 16) throw new Error("Enroll UX did not surface a manual secret");

      const code = totpCode(secret);
      await page.getByLabel(/authentication code/i).fill(code);
      await page.getByRole("button", { name: /confirm enrollment/i }).click();
      await page.getByRole("heading", { name: /^overview$/i }).waitFor({ timeout: 45000 });
      reachedAal2 = true;
    }

    if (!reachedAal2) throw new Error("Did not reach AAL2 admin session");

    const shots = [
      ["/admin", "overview-1440.png"],
      ["/admin/orgs", "orgs-1440.png"],
      ["/admin/users", "users-1440.png"],
      ["/admin/plans", "plans-1440.png"],
      ["/admin/pricing", "pricing-1440.png"],
      ["/admin/billing", "billing-1440.png"],
      ["/admin/transactions", "transactions-1440.png"],
      ["/admin/ai-credits", "ai-credits-1440.png"],
      ["/admin/api-usage", "api-usage-1440.png"],
      ["/admin/automation", "automation-1440.png"],
      ["/admin/cms", "cms-1440.png"],
      ["/admin/finance", "finance-1440.png"],
      ["/admin/roles", "roles-1440.png"],
      ["/admin/audit", "audit-1440.png"],
    ];

    for (const [path, file] of shots) {
      await page.goto(`${ADMIN_URL}${path}`, { waitUntil: "networkidle", timeout: 60000 });
      const challenged =
        (await page.getByRole("button", { name: /start totp enrollment/i }).count()) > 0 ||
        (await page.getByRole("heading", { name: /multi-factor authentication/i }).count()) > 0;
      if (challenged) {
        throw new Error(`Still challenged for MFA on ${path} (url=${page.url()})`);
      }
      const secretVisible = await page.locator('[data-testid="mfa-manual-secret"]').count();
      if (secretVisible > 0) {
        throw new Error("Refusing to screenshot page that shows MFA manual secret");
      }
      await page.screenshot({ path: resolve(OUT_DIR, file), fullPage: true });
    }

    // Mobile density check on overview
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${ADMIN_URL}/admin`, { waitUntil: "networkidle", timeout: 60000 });
    await page.screenshot({ path: resolve(OUT_DIR, "overview-375.png"), fullPage: true });

    console.log(`Wrote Batch 4 admin screenshots to ${OUT_DIR}`);
  } finally {
    await browser.close();
    const cleanup = await adminDeleteAllFactors(url, serviceRole, operatorUserId);
    if (cleanup.ok) {
      console.log("Ephemeral MFA factors removed.");
    } else {
      console.error("MFA cleanup failed — remove operator factors in Studio if locked.");
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "screenshot-admin-batch4 failed");
  process.exit(1);
});
