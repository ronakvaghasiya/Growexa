#!/usr/bin/env node
/**
 * Local-only Growexa seed via Supabase Auth Admin HTTP API + PostgREST.
 *
 * Creates:
 *   1) platform operator → platform_admins (super_admin)
 *   2) one empty agency|business tenant (owner membership, onboarded)
 *   3) optional creator + brand tenants (default local-*@growexa.dev when unset)
 *
 * Does NOT create leads, clients, GMV, campaigns, or marketplace fixtures.
 * Never prints passwords. Credentials live in gitignored supabase/.env.seed.
 *
 * Usage: pnpm seed:local
 */

import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SEED_ENV_PATH = resolve(ROOT, "supabase/.env.seed");
const LOCAL_ONLY_NOTE = "local-dev-seed · not a customer/pilot account";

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

function requireVar(env, name) {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing ${name}. Copy supabase/.env.seed.example → supabase/.env.seed and fill values (gitignored).`,
    );
  }
  return value;
}

function validatePassword(password) {
  if (password.length < 10 || password.length > 128) {
    throw new Error("Password must be 10–128 characters (Growexa policy).");
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error("Password needs at least one letter and one number.");
  }
}

function slugify(name, userId) {
  let slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length < 2) slug = `org-${userId.replace(/-/g, "").slice(0, 8)}`;
  return `${slug.slice(0, 48)}-${userId.replace(/-/g, "").slice(0, 6)}`;
}

function createApi(url, serviceRole) {
  const base = url.replace(/\/$/, "");
  const authHeaders = {
    apikey: serviceRole,
    Authorization: `Bearer ${serviceRole}`,
    "Content-Type": "application/json",
  };

  async function auth(pathname, init = {}) {
    const res = await fetch(`${base}/auth/v1${pathname}`, {
      ...init,
      headers: { ...authHeaders, ...(init.headers ?? {}) },
    });
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    if (!res.ok) {
      const msg = typeof body === "object" && body?.msg ? body.msg : text || res.statusText;
      throw new Error(`Auth ${init.method ?? "GET"} ${pathname}: ${res.status} ${msg}`);
    }
    return body;
  }

  async function rest(pathname, init = {}) {
    const res = await fetch(`${base}/rest/v1${pathname}`, {
      ...init,
      headers: {
        ...authHeaders,
        Prefer: init.prefer ?? "return=representation",
        ...(init.headers ?? {}),
      },
    });
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    if (!res.ok) {
      const msg =
        typeof body === "object" && (body?.message || body?.hint)
          ? `${body.message ?? ""} ${body.hint ?? ""}`.trim()
          : text || res.statusText;
      throw new Error(`REST ${init.method ?? "GET"} ${pathname}: ${res.status} ${msg}`);
    }
    return body;
  }

  return { auth, rest };
}

async function findUserByEmail(api, email) {
  const page = await api.auth("/admin/users?page=1&per_page=200");
  const users = page?.users ?? [];
  return users.find((u) => u.email?.toLowerCase() === email.toLowerCase()) ?? null;
}

async function ensureAuthUser(api, { email, password, displayName }) {
  const existing = await findUserByEmail(api, email);
  const meta = {
    display_name: displayName,
    growexa_local_seed: true,
    growexa_seed_note: LOCAL_ONLY_NOTE,
  };

  if (existing) {
    const user = await api.auth(`/admin/users/${existing.id}`, {
      method: "PUT",
      body: JSON.stringify({
        password,
        email_confirm: true,
        user_metadata: { ...(existing.user_metadata ?? {}), ...meta },
      }),
    });
    return { user, created: false };
  }

  const user = await api.auth("/admin/users", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: meta,
    }),
  });
  return { user, created: true };
}

function generateLocalPassword() {
  // Letter + digit guaranteed; 16 chars — never logged.
  return `Gx${randomBytes(8).toString("base64url").replace(/[^A-Za-z0-9]/g, "x").slice(0, 12)}9`;
}

/** Upsert keys into gitignored supabase/.env.seed without printing values. */
function upsertSeedEnv(updates) {
  let raw = existsSync(SEED_ENV_PATH) ? readFileSync(SEED_ENV_PATH, "utf8") : "";
  const lines = raw.length ? raw.split(/\r?\n/) : [];
  const keys = Object.keys(updates);
  const seen = new Set();
  const next = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return line;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) return line;
    const key = trimmed.slice(0, eq).trim();
    if (!(key in updates)) return line;
    seen.add(key);
    return `${key}=${updates[key]}`;
  });
  for (const key of keys) {
    if (!seen.has(key)) next.push(`${key}=${updates[key]}`);
  }
  if (!next.length || next[next.length - 1] !== "") next.push("");
  writeFileSync(SEED_ENV_PATH, next.join("\n"), { mode: 0o600 });
}

async function ensureOnboardedTenant(api, {
  email,
  password,
  displayName,
  orgName,
  orgType,
}) {
  validatePassword(password);
  const account = await ensureAuthUser(api, { email, password, displayName });

  await api.rest("/profiles", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      id: account.user.id,
      display_name: displayName,
      onboarding_completed_at: new Date().toISOString(),
    }),
  });

  const memberships = await api.rest(
    `/organization_memberships?user_id=eq.${account.user.id}&status=eq.active&select=organization_id,organizations(id,name,slug,org_type)&order=created_at.asc&limit=20`,
  );
  const match = (memberships ?? []).find((m) => m.organizations?.org_type === orgType);
  let orgId = match?.organization_id ?? null;
  let orgSlug = match?.organizations?.slug ?? null;

  if (!orgId) {
    const slug = slugify(orgName, account.user.id);
    const orgs = await api.rest("/organizations", {
      method: "POST",
      body: JSON.stringify({
        name: `${orgName} (local seed)`,
        slug,
        org_type: orgType,
        created_by: account.user.id,
        status: "active",
      }),
    });
    orgId = orgs[0].id;
    orgSlug = orgs[0].slug;

    await api.rest("/organization_memberships", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        organization_id: orgId,
        user_id: account.user.id,
        role: "owner",
        status: "active",
      }),
    });
  }

  // Skip first-run welcome modal for seeded accounts (local UX + E2E)
  try {
    const existing = await api.rest(
      `/user_adoption_progress?user_id=eq.${account.user.id}&organization_id=eq.${orgId}&surface=eq.dashboard&select=id&limit=1`,
    );
    const payload = {
      welcome_seen_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (Array.isArray(existing) && existing[0]?.id) {
      await api.rest(`/user_adoption_progress?id=eq.${existing[0].id}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(payload),
      });
    } else {
      await api.rest("/user_adoption_progress", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          user_id: account.user.id,
          organization_id: orgId,
          surface: "dashboard",
          tour_status: "not_started",
          tour_step_index: 0,
          visit_flags: {},
          ...payload,
        }),
      });
    }
  } catch (err) {
    console.warn("user_adoption_progress skipped:", err.message);
  }

  return { ...account, orgId, orgSlug, orgType };
}

async function main() {
  const fileEnv = loadEnvFile(SEED_ENV_PATH);
  const env = { ...process.env, ...fileEnv };

  const url = (env.SEED_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const serviceRole = (
    env.SEED_SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();

  if (!url || !serviceRole) {
    throw new Error(
      "Need SEED_SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SEED_SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_ROLE_KEY).",
    );
  }
  if (!/127\.0\.0\.1|localhost/.test(url)) {
    throw new Error("Refusing to seed non-local Supabase URL. This script is local Docker only.");
  }

  const operatorEmail = requireVar(env, "SEED_OPERATOR_EMAIL");
  const operatorPassword = requireVar(env, "SEED_OPERATOR_PASSWORD");
  const tenantEmail = requireVar(env, "SEED_TENANT_EMAIL");
  const tenantPassword = requireVar(env, "SEED_TENANT_PASSWORD");
  validatePassword(operatorPassword);
  validatePassword(tenantPassword);

  if (operatorEmail.toLowerCase() === tenantEmail.toLowerCase()) {
    throw new Error("SEED_OPERATOR_EMAIL and SEED_TENANT_EMAIL must differ.");
  }

  const operatorDisplay =
    (env.SEED_OPERATOR_DISPLAY_NAME || "Local Dev Operator").trim() || "Local Dev Operator";
  const tenantDisplay =
    (env.SEED_TENANT_DISPLAY_NAME || "Local Dev Tenant Owner").trim() ||
    "Local Dev Tenant Owner";
  const orgName =
    (env.SEED_TENANT_ORG_NAME || "Local Dev Agency").trim() || "Local Dev Agency";
  const orgTypeRaw = (env.SEED_TENANT_ORG_TYPE || "agency").trim().toLowerCase();
  if (orgTypeRaw !== "agency" && orgTypeRaw !== "business") {
    throw new Error('SEED_TENANT_ORG_TYPE must be "agency" or "business".');
  }
  const orgType = orgTypeRaw;

  const api = createApi(url, serviceRole);

  const operator = await ensureAuthUser(api, {
    email: operatorEmail,
    password: operatorPassword,
    displayName: operatorDisplay,
  });

  await api.rest("/profiles", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      id: operator.user.id,
      display_name: operatorDisplay,
      onboarding_completed_at: new Date().toISOString(),
    }),
  });

  await api.rest("/platform_admins", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      user_id: operator.user.id,
      admin_role: "super_admin",
      note: LOCAL_ONLY_NOTE,
      revoked_at: null,
    }),
  });

  const tenant = await ensureOnboardedTenant(api, {
    email: tenantEmail,
    password: tenantPassword,
    displayName: tenantDisplay,
    orgName,
    orgType,
  });

  if (orgType === "agency" && tenant.orgId) {
    try {
      await api.rest("/agency_workspace_settings", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          agency_organization_id: tenant.orgId,
          display_name: `${orgName} (local seed)`,
          timezone: "Asia/Kolkata",
          default_currency: "INR",
          notes: LOCAL_ONLY_NOTE,
        }),
      });
    } catch (err) {
      // Non-fatal if agency tables unavailable on a partial local DB.
      console.warn("agency_workspace_settings skipped:", err.message);
    }
    try {
      // Local seed uses Growth-tier client/seat headroom so E2E create flows don't flake at starter=3.
      await api.rest("/agency_quota_snapshots", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          agency_organization_id: tenant.orgId,
          clients_used: 0,
          clients_limit: 25,
          seats_used: 0,
          seats_limit: 10,
          plan_code: "growth",
        }),
      });
    } catch (err) {
      console.warn("agency_quota_snapshots skipped:", err.message);
    }
  }

  // Creator + brand tenants for local marketplace / tools journeys
  const creatorEmail =
    (env.SEED_CREATOR_EMAIL || "local-creator@growexa.dev").trim().toLowerCase();
  const brandEmail = (env.SEED_BRAND_EMAIL || "local-brand@growexa.dev").trim().toLowerCase();
  let creatorPassword = (env.SEED_CREATOR_PASSWORD || "").trim();
  let brandPassword = (env.SEED_BRAND_PASSWORD || "").trim();
  const seedUpdates = {};
  if (!creatorPassword) {
    creatorPassword = generateLocalPassword();
    seedUpdates.SEED_CREATOR_PASSWORD = creatorPassword;
  }
  if (!brandPassword) {
    brandPassword = generateLocalPassword();
    seedUpdates.SEED_BRAND_PASSWORD = brandPassword;
  }
  seedUpdates.SEED_CREATOR_EMAIL = creatorEmail;
  seedUpdates.SEED_BRAND_EMAIL = brandEmail;
  if (!env.SEED_CREATOR_DISPLAY_NAME) seedUpdates.SEED_CREATOR_DISPLAY_NAME = "Local Dev Creator";
  if (!env.SEED_BRAND_DISPLAY_NAME) seedUpdates.SEED_BRAND_DISPLAY_NAME = "Local Dev Brand";
  if (!env.SEED_CREATOR_ORG_NAME) seedUpdates.SEED_CREATOR_ORG_NAME = "Local Dev Creator Org";
  if (!env.SEED_BRAND_ORG_NAME) seedUpdates.SEED_BRAND_ORG_NAME = "Local Dev Brand Org";
  upsertSeedEnv(seedUpdates);

  const reserved = new Set([
    operatorEmail.toLowerCase(),
    tenantEmail.toLowerCase(),
  ]);
  if (reserved.has(creatorEmail) || reserved.has(brandEmail) || creatorEmail === brandEmail) {
    throw new Error("Creator/brand seed emails must be unique vs operator/tenant and each other.");
  }

  const creator = await ensureOnboardedTenant(api, {
    email: creatorEmail,
    password: creatorPassword,
    displayName: (env.SEED_CREATOR_DISPLAY_NAME || "Local Dev Creator").trim(),
    orgName: (env.SEED_CREATOR_ORG_NAME || "Local Dev Creator Org").trim(),
    orgType: "creator",
  });

  const brand = await ensureOnboardedTenant(api, {
    email: brandEmail,
    password: brandPassword,
    displayName: (env.SEED_BRAND_DISPLAY_NAME || "Local Dev Brand").trim(),
    orgName: (env.SEED_BRAND_ORG_NAME || "Local Dev Brand Org").trim(),
    orgType: "brand",
  });

  console.log("Local seed complete (dev-only fixtures, no customer/pilot data).");
  console.log(
    `  operator: ${operatorEmail} (${operator.created ? "created" : "updated"}) → platform_admins`,
  );
  console.log(
    `  tenant:   ${tenantEmail} (${tenant.created ? "created" : "updated"}) → ${orgType} org ${tenant.orgSlug ?? tenant.orgId}`,
  );
  console.log(
    `  creator:  ${creatorEmail} (${creator.created ? "created" : "updated"}) → creator org ${creator.orgSlug ?? creator.orgId}`,
  );
  console.log(
    `  brand:    ${brandEmail} (${brand.created ? "created" : "updated"}) → brand org ${brand.orgSlug ?? brand.orgId}`,
  );
  console.log("  leads/clients/GMV: none (empty tenant for CRM E2E)");
  console.log(
    `  credentials file: ${existsSync(SEED_ENV_PATH) ? "supabase/.env.seed (gitignored)" : "process env only"}`,
  );
  console.log("  passwords: not printed");
}

main().catch((err) => {
  console.error("seed-local failed:", err?.message || err);
  process.exitCode = 1;
});
