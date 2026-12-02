import assert from "node:assert/strict";
import test from "node:test";
import { formatCommercialValue } from "./commercial-metrics";
import type { CommercialMetricLine } from "@growexa/analytics";

function line(partial: Partial<CommercialMetricLine> & Pick<CommercialMetricLine, "key" | "label">): CommercialMetricLine {
  return {
    value: 0,
    unit: "count",
    provenance: "verified",
    source: "test",
    asOf: null,
    ...partial,
  };
}

test("formatCommercialValue labels unavailable honestly", () => {
  assert.equal(
    formatCommercialValue(
      line({
        key: "gross_minor",
        label: "Gross",
        value: null,
        unit: "minor_units",
        provenance: "unavailable",
      }),
    ),
    "Unavailable",
  );
});

test("formatCommercialValue formats INR minor as rupees", () => {
  assert.equal(
    formatCommercialValue(
      line({
        key: "subscription_revenue_minor",
        label: "Subscription revenue",
        value: 0,
        unit: "minor_units",
        provenance: "verified",
      }),
    ),
    "₹0",
  );
});
