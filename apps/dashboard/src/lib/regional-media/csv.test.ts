import assert from "node:assert/strict";
import test from "node:test";
import { parseRegionalMediaCsv } from "./csv";

test("parses fixture CSV headers", () => {
  const csv = `platform,handle,display_name,page_url,region_id,category
instagram,local_dev_ahmedabad_news,Local Dev Ahmedabad News,https://example.com/x,in-gj-ahmedabad,news
`;
  const parsed = parseRegionalMediaCsv(csv);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0]!.handle, "local_dev_ahmedabad_news");
  assert.equal(parsed.rows[0]!.regionId, "in-gj-ahmedabad");
});

test("rejects empty csv", () => {
  const parsed = parseRegionalMediaCsv("  ");
  assert.equal(parsed.ok, false);
});
