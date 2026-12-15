#!/usr/bin/env node
/**
 * Local DR dump → restore dry-run (SCRUM-266 / B-BACKUP-1 local evidence).
 *
 * - Schema-only dump of local Supabase Postgres (public + auth; no row data / PII).
 * - Creates scratch DB, restores schema (no-owner / no-acl), verifies tables + RLS.
 * - Writes redacted evidence under .local/dr-dumps/ (gitignored).
 * - Never prints DB passwords or dump contents.
 *
 * Usage:
 *   pnpm dr:local
 *   GROWEXA_DR_KEEP_DUMP=1 pnpm dr:local
 */
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DUMP_DIR = join(ROOT, ".local", "dr-dumps");
const SCRATCH_DB = "growexa_dr_restore_scratch";
const DB_HOST = process.env.GROWEXA_DR_DB_HOST ?? "127.0.0.1";
const DB_PORT = process.env.GROWEXA_DR_DB_PORT ?? "54322";
const DB_USER = process.env.GROWEXA_DR_DB_USER ?? "postgres";
/** Local Supabase default — never log this. */
const DB_PASSWORD = process.env.GROWEXA_DR_DB_PASSWORD ?? "postgres";
const KEEP_DUMP = process.env.GROWEXA_DR_KEEP_DUMP === "1";
const DB_CONTAINER = process.env.GROWEXA_DR_DB_CONTAINER ?? "supabase_db_Growexa";

function run(cmd, opts = {}) {
  return execSync(cmd, {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, PGPASSWORD: DB_PASSWORD },
    stdio: ["ignore", "pipe", "pipe"],
    ...opts,
  });
}

function docker(cmd) {
  try {
    return execSync(`sg docker -c ${JSON.stringify(cmd)}`, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (sgErr) {
    try {
      return execSync(cmd, {
        cwd: ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (directErr) {
      throw new Error(
        `docker failed:\n${sgErr.stderr || sgErr.message}\n${directErr.stderr || directErr.message}`,
      );
    }
  }
}

function psql(database, sql) {
  const oneLine = sql.replace(/\s+/g, " ").trim();
  return run(
    `psql -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${database} -v ON_ERROR_STOP=1 -tAc ${JSON.stringify(oneLine)}`,
  ).trim();
}

function assertLocalOnly() {
  if (DB_HOST !== "127.0.0.1" && DB_HOST !== "localhost") {
    throw new Error(
      `Refuse non-local host ${DB_HOST}. Set GROWEXA_DR_DB_HOST only for local Docker.`,
    );
  }
}

function sha256File(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

/** Strip role/ACL lines so scratch restore works as plain postgres. */
function sanitizeDump(sql) {
  return sql
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      if (/^SET\s+ROLE\b/i.test(t)) return false;
      if (/^RESET\s+ROLE\b/i.test(t)) return false;
      if (/^ALTER\s+.*\sOWNER\s+TO\b/i.test(t)) return false;
      if (/^GRANT\b/i.test(t)) return false;
      if (/^REVOKE\b/i.test(t)) return false;
      if (/^ALTER\s+DEFAULT\s+PRIVILEGES\b/i.test(t)) return false;
      return true;
    })
    .join("\n");
}

function dumpSchemaOnly(dumpPath) {
  // Prefer pg_dump inside the DB container — schema-only, no owner/acl, no data.
  const inner = [
    "pg_dump",
    "-U",
    "postgres",
    "--schema-only",
    "--no-owner",
    "--no-acl",
    "--schema=public",
    "--schema=auth",
    "postgres",
  ].join(" ");
  const raw = docker(`docker exec ${DB_CONTAINER} ${inner}`);
  const sanitized = sanitizeDump(raw);
  writeFileSync(dumpPath, sanitized);
}

function main() {
  assertLocalOnly();
  mkdirSync(DUMP_DIR, { recursive: true });

  const startedAt = new Date().toISOString();
  const stamp = startedAt.replace(/[:.]/g, "-");
  const dumpPath = join(DUMP_DIR, `schema-${stamp}.sql`);
  const evidencePath = join(DUMP_DIR, "LAST_DRILL.json");

  console.log("DR local: checking local Supabase DB…");
  const liveDb = psql("postgres", "SELECT current_database()");
  if (liveDb !== "postgres") {
    throw new Error(`Unexpected database ${liveDb}`);
  }
  const publicTableCount = Number(
    psql(
      "postgres",
      "SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'",
    ),
  );
  if (!Number.isFinite(publicTableCount) || publicTableCount < 10) {
    throw new Error(`Unexpected public table count: ${publicTableCount}`);
  }

  console.log(
    `DR local: dumping schema-only (public,auth, no-owner/acl) (${publicTableCount} public tables)…`,
  );
  dumpSchemaOnly(dumpPath);

  if (!existsSync(dumpPath) || statSync(dumpPath).size < 1000) {
    throw new Error("Schema dump missing or too small");
  }

  const raw = readFileSync(dumpPath, "utf8");
  if (/\nCOPY\s+/i.test(raw) || /\nINSERT\s+INTO\s+/i.test(raw)) {
    throw new Error(
      "Dump contains data statements — refuse to keep. Re-run with schema-only expectations.",
    );
  }
  const dumpBytes = statSync(dumpPath).size;
  const dumpSha256 = sha256File(dumpPath);

  console.log("DR local: creating scratch DB and restoring schema…");
  psql("postgres", `DROP DATABASE IF EXISTS ${SCRATCH_DB}`);
  psql("postgres", `CREATE DATABASE ${SCRATCH_DB}`);
  for (const ext of ["pgcrypto", '"uuid-ossp"']) {
    try {
      psql(SCRATCH_DB, `CREATE EXTENSION IF NOT EXISTS ${ext}`);
    } catch {
      /* optional */
    }
  }

  // Continue past extension/role noise that may remain; verify tables after.
  run(
    `psql -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${SCRATCH_DB} -v ON_ERROR_STOP=0 -f ${JSON.stringify(dumpPath)}`,
  );

  const restoredTables = Number(
    psql(
      SCRATCH_DB,
      "SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'",
    ),
  );
  const rlsEnabled = Number(
    psql(
      SCRATCH_DB,
      "SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relrowsecurity",
    ),
  );
  const sampleTables = psql(
    SCRATCH_DB,
    `SELECT coalesce(string_agg(tablename, ',' ORDER BY tablename), '') FROM (
       SELECT tablename FROM pg_tables WHERE schemaname = 'public'
         AND tablename IN ('organizations','profiles','leads','support_tickets','app_notifications')
     ) s`,
  );

  // Require majority restore — auth/extension edge failures may drop a few objects.
  const minTables = Math.max(10, Math.floor(publicTableCount * 0.8));
  if (restoredTables < minTables) {
    throw new Error(
      `Restore produced too few tables: ${restoredTables} (source ${publicTableCount}, min ${minTables})`,
    );
  }
  if (rlsEnabled < 1) {
    throw new Error("No RLS-enabled tables after restore — unexpected");
  }
  for (const required of [
    "organizations",
    "profiles",
    "support_tickets",
    "app_notifications",
  ]) {
    if (!sampleTables.includes(required)) {
      throw new Error(`Missing required table after restore: ${required}`);
    }
  }

  console.log("DR local: dropping scratch DB…");
  psql("postgres", `DROP DATABASE IF EXISTS ${SCRATCH_DB}`);

  const finishedAt = new Date().toISOString();
  const durationMs = Date.parse(finishedAt) - Date.parse(startedAt);

  const evidence = {
    ticket: "SCRUM-266",
    drill: "local-schema-dump-restore",
    environment: "local-docker-supabase",
    host: DB_HOST,
    port: Number(DB_PORT),
    startedAt,
    finishedAt,
    durationMs,
    sourcePublicTableCount: publicTableCount,
    restoredPublicTableCount: restoredTables,
    rlsEnabledTableCount: rlsEnabled,
    sampleTablesPresent: sampleTables.split(",").filter(Boolean),
    dump: {
      pathRelative: ".local/dr-dumps/schema-*.sql (gitignored)",
      method: "pg_dump --schema-only --no-owner --no-acl -n public -n auth",
      bytes: dumpBytes,
      sha256: dumpSha256,
      containsDataStatements: false,
      keptOnDisk: KEEP_DUMP,
    },
    limitations: [
      "Schema-only restore — does not prove cloud PITR or auth.users recovery",
      "Roles/ACLs stripped for scratch restore; production restore uses platform roles",
      "Not a production host drill; B-BACKUP-1 cloud row remains owner-gated",
      "Dump files must never be committed",
    ],
    result: "pass",
  };

  writeFileSync(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);

  if (!KEEP_DUMP) {
    rmSync(dumpPath, { force: true });
  }

  console.log(
    JSON.stringify(
      {
        result: evidence.result,
        durationMs: evidence.durationMs,
        sourcePublicTableCount: evidence.sourcePublicTableCount,
        restoredPublicTableCount: evidence.restoredPublicTableCount,
        rlsEnabledTableCount: evidence.rlsEnabledTableCount,
        sampleTablesPresent: evidence.sampleTablesPresent,
        dumpSha256: evidence.dump.sha256,
        dumpBytes: evidence.dump.bytes,
        evidencePath: ".local/dr-dumps/LAST_DRILL.json",
      },
      null,
      2,
    ),
  );
}

try {
  main();
} catch (err) {
  console.error("DR local FAILED:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
}
