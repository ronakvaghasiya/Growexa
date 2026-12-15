#!/usr/bin/env node
/**
 * Optional local-dev catalog fixtures (NOT customer data).
 * Labels every row as local-dev-fixture. Requires seed:local first.
 *
 * Usage: pnpm seed:catalog-fixtures
 * Env: supabase/.env.seed (same as seed:local)
 */

import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SEED_ENV_PATH = resolve(ROOT, "supabase/.env.seed");
const FIXTURE_NOTE = "local-dev-fixture · not a customer/pilot";

function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const raw of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

async function main() {
  const fileEnv = loadEnvFile(SEED_ENV_PATH);
  const env = { ...fileEnv, ...process.env };
  const url = (
    env.SEED_SUPABASE_URL ||
    env.NEXT_PUBLIC_SUPABASE_URL ||
    env.SUPABASE_URL ||
    "http://127.0.0.1:54321"
  ).replace(/\/$/, "");
  const serviceRole =
    env.SEED_SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    "";
  const tenantEmail = env.SEED_TENANT_EMAIL || "";
  if (!serviceRole || !tenantEmail) {
    throw new Error(
      "Need SEED_SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_ROLE_KEY) + SEED_TENANT_EMAIL in supabase/.env.seed",
    );
  }

  const headers = {
    apikey: serviceRole,
    Authorization: `Bearer ${serviceRole}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };

  const usersRes = await fetch(
    `${url}/auth/v1/admin/users?page=1&per_page=200`,
    { headers },
  );
  const usersBody = await usersRes.json();
  const users = usersBody?.users ?? usersBody ?? [];
  const tenant = users.find((u) => u.email === tenantEmail);
  if (!tenant) throw new Error(`Tenant user ${tenantEmail} not found — run pnpm seed:local first`);

  const memRes = await fetch(
    `${url}/rest/v1/organization_memberships?user_id=eq.${tenant.id}&select=organization_id&limit=1`,
    { headers },
  );
  const mems = await memRes.json();
  const orgId = mems?.[0]?.organization_id;
  if (!orgId) throw new Error("No organization membership for tenant");

  const catRes = await fetch(
    `${url}/rest/v1/marketplace_categories?slug=eq.tech&select=id&limit=1`,
    { headers },
  );
  const cats = await catRes.json();
  const categoryId = cats?.[0]?.id ?? null;

  const profileRes = await fetch(`${url}/rest/v1/marketplace_creator_profiles`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      organization_id: orgId,
      owner_user_id: tenant.id,
      display_name: "Local Dev Creator",
      headline: FIXTURE_NOTE,
      bio: "Seeded local-dev fixture for discovery tests — not a live creator.",
      niche: "tech",
      region: "IN-GJ",
      language_codes: ["en", "gu"],
      category_id: categoryId,
      platforms: ["instagram"],
      portfolio_urls: ["https://example.com/local-dev-fixture"],
      visibility: "directory",
      status: "published",
      directory_opt_in: true,
      published_at: new Date().toISOString(),
    }),
  });
  if (!profileRes.ok) {
    const t = await profileRes.text();
    if (!t.includes("duplicate") && profileRes.status !== 409) {
      console.warn("profile seed:", profileRes.status, t.slice(0, 200));
    }
  }

  const campRes = await fetch(`${url}/rest/v1/campaigns`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      organization_id: orgId,
      name: "Local Dev Campaign Fixture",
      status: "draft",
      lifecycle_status: "draft",
      wizard_step: "objective",
      objective: FIXTURE_NOTE,
      audience_summary: "local-dev only",
      channels: ["instagram"],
      currency: "INR",
      timezone: "Asia/Kolkata",
      created_by: tenant.id,
      accepting_applications: false,
    }),
  });
  if (!campRes.ok) {
    console.warn("campaign seed:", campRes.status, (await campRes.text()).slice(0, 200));
  }

  console.log("Catalog fixtures seeded for org", orgId, "— labeled local-dev-fixture only.");
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
