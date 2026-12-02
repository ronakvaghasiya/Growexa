import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const APP_ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..", "app");

function walkTsx(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walkTsx(path));
    else if (name.endsWith(".tsx")) out.push(path);
  }
  return out;
}

test("admin product UI copy has no SCRUM/MVP/sprint jargon", () => {
  const files = walkTsx(APP_ROOT);
  assert.ok(files.length > 10, "expected admin app routes");
  const banned = /\b(SCRUM-\d+|Jira|MVP|sprint\s*\d+)\b/i;
  const offenders: string[] = [];
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    // Strip import paths / comments lightly — still catch string literals.
    if (banned.test(src)) offenders.push(file.replace(APP_ROOT, "app"));
  }
  assert.deepEqual(offenders, []);
});
