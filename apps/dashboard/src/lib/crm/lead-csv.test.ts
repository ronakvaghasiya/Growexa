import assert from "node:assert/strict";
import test from "node:test";
import { escapeCsvField, leadCsvTemplate, leadsToCsv, parseLeadCsv, sanitizeCsvCell } from "./lead-csv";

test("formula injection neutralized", () => {
  assert.equal(sanitizeCsvCell("=CMD()"), "'=CMD()");
  assert.ok(escapeCsvField("+1-555").startsWith("'") || escapeCsvField("+1-555") === "'+1-555");
});

test("parse valid csv and reject bad rows", () => {
  const csv = `name,email,status\nAda,ada@example.com,new\nBad,,won\nAda2,ada@example.com,contacted\n`;
  const result = parseLeadCsv(csv);
  // Ada ok; Bad ok (name only); Ada2 duplicate email → error
  assert.equal(result.rows.length, 2);
  assert.ok(result.errors.some((e) => e.message.includes("Duplicate")));
});

test("export round-trip headers", () => {
  const out = leadsToCsv([
    {
      full_name: "Ada",
      email: "ada@example.com",
      phone: null,
      source: "web",
      status: "new",
      notes: "hello, world",
      next_action: null,
    },
  ]);
  assert.ok(out.includes("full_name,email"));
  assert.ok(out.includes('"hello, world"'));
});

test("template is headers only — no fake customers", () => {
  const tpl = leadCsvTemplate();
  assert.equal(tpl.trim(), "full_name,email,phone,source,status,notes,next_action");
  assert.equal(tpl.split("\n").filter(Boolean).length, 1);
});
