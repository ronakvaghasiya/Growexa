#!/usr/bin/env node
/**
 * Local-only Growexa seed via Supabase Auth Admin HTTP API + PostgREST.
 *
 * Creates:
 *   1) platform operator → platform_admins (super_admin)
 *   2) one empty agency|business tenant (owner membership, onboarded)
 *
 * Does NOT create leads, clients, GMV, campaigns, or marketplace fixtures.
 * Never prints passwords. Credentials live in gitignored supabase/.env.seed.
 *
 * Usage: pnpm seed:local
 */

import { existsSync, readFileSync } from "node:fs";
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

  const tenant = await ensureAuthUser(api, {
    email: tenantEmail,
    password: tenantPassword,
    displayName: tenantDisplay,
  });

  await api.rest("/profiles", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      id: tenant.user.id,
      display_name: tenantDisplay,
      onboarding_completed_at: new Date().toISOString(),
    }),
  });

  const memberships = await api.rest(
    `/organization_memberships?user_id=eq.${tenant.user.id}&status=eq.active&select=organization_id,organizations(id,name,slug,org_type)&order=created_at.asc&limit=1`,
  );

  let orgId = memberships?.[0]?.organization_id ?? null;
  let orgSlug = memberships?.[0]?.organizations?.slug ?? null;

  if (!orgId) {
    const slug = slugify(orgName, tenant.user.id);
    const orgs = await api.rest("/organizations", {
      method: "POST",
      body: JSON.stringify({
        name: `${orgName} (local seed)`,
        slug,
        org_type: orgType,
        created_by: tenant.user.id,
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
        user_id: tenant.user.id,
        role: "owner",
        status: "active",
      }),
    });
  }

  if (orgType === "agency" && orgId) {
    try {
      await api.rest("/agency_workspace_settings", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          agency_organization_id: orgId,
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
  }

  console.log("Local seed complete (dev-only fixtures, no customer/pilot data).");
  console.log(
    `  operator: ${operatorEmail} (${operator.created ? "created" : "updated"}) → platform_admins`,
  );
  console.log(
    `  tenant:   ${tenantEmail} (${tenant.created ? "created" : "updated"}) → ${orgType} org ${orgSlug ?? orgId}`,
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
