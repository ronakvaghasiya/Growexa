/** Verified = ledger/system sourced; estimated = labeled self-report; unavailable = gated/missing. */
export type MetricProvenance = "verified" | "estimated" | "unavailable";

export type MetricValue = {
  key: string;
  value: number | null;
  unit: "count" | "ratio" | "minor_units" | "hours";
  provenance: MetricProvenance;
  source: string;
  /** ISO timestamp of last source sample; null when unavailable */
  asOf: string | null;
};

export type DateRange = {
  fromMs: number;
  toMs: number;
};

export type DashboardSnapshot = {
  organizationId: string;
  roleSurface: "creator" | "brand" | "agency";
  range: DateRange;
  metrics: MetricValue[];
  freshnessMs: number | null;
  generatedAt: string;
};

export type ReportSnapshot = {
  id: string;
  organizationId: string;
  periodKey: string;
  timezone: string;
  metrics: MetricValue[];
  generatedAt: string;
  sourceLabels: string[];
};
