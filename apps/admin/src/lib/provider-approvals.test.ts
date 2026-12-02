import assert from "node:assert/strict";
import { test } from "node:test";
import {
  countProviderStates,
  listAdminProviderApprovals,
  providerStateLabel,
} from "./provider-approvals";

test("default admin provider checklist is fail-closed", () => {
  const rows = listAdminProviderApprovals({});
  assert.equal(rows.length, 7);
  for (const row of rows) {
    assert.notEqual(row.state, "live", row.id);
    assert.ok(!/SCRUM|Jira|mvp/i.test(`${row.label}${row.summary}`));
  }
  const counts = countProviderStates(rows);
  assert.equal(counts.live, 0);
  assert.equal(providerStateLabel("not_live"), "Not live");
});

test("partial Meta config surfaces pending approval, not live", () => {
  const rows = listAdminProviderApprovals({
    META_APP_ID: "1",
    META_APP_SECRET: "s",
  });
  const ig = rows.find((r) => r.id === "meta-instagram");
  assert.equal(ig?.state, "pending_approval");
});
