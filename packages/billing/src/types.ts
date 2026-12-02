/** Shared billing domain types — amounts are always integer minor units. */

export type CurrencyCode = "INR";

export type BillingInterval = "month" | "year";

export type SubscriptionStatus =
  | "trialing"
  | "incomplete"
  | "active"
  | "past_due"
  | "canceling"
  | "canceled"
  | "expired";

export type PaymentEventStatus = "received" | "processed" | "ignored" | "failed";

export type InvoiceStatus = "draft" | "open" | "paid" | "void" | "refunded";

export type RefundStatus = "requested" | "approved" | "denied" | "processing" | "succeeded" | "failed";

export type Money = {
  amountMinor: number;
  currency: CurrencyCode;
};

export type PlanEntitlements = {
  seats: number;
  leadsPerMonth: number;
  aiCreditsPerMonth: number;
  features: readonly string[];
};

export type PlanVersion = {
  id: string;
  code: string;
  name: string;
  version: number;
  interval: BillingInterval;
  /** Draft catalog amounts — never treat as approved list price until pricesApproved. */
  amountMinor: number;
  currency: CurrencyCode;
  pricesApproved: boolean;
  entitlements: PlanEntitlements;
  active: boolean;
};

export type SubscriptionRecord = {
  id: string;
  organizationId: string;
  planVersionId: string;
  status: SubscriptionStatus;
  provider: "razorpay" | "none";
  providerSubscriptionId: string | null;
  providerCustomerId: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  pendingPlanVersionId: string | null;
  pendingEffectiveAt: string | null;
  idempotencyKey: string;
};

export type PaymentEventRecord = {
  id: string;
  organizationId: string | null;
  provider: "razorpay";
  providerEventId: string;
  eventType: string;
  status: PaymentEventStatus;
  payloadHash: string;
  processedAt: string | null;
};

export type InvoiceLine = {
  description: string;
  quantity: number;
  unitAmountMinor: number;
  amountMinor: number;
};

export type InvoiceRecord = {
  id: string;
  organizationId: string;
  subscriptionId: string | null;
  invoiceNumber: string;
  status: InvoiceStatus;
  currency: CurrencyCode;
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  taxRateBps: number | null;
  gstin: string | null;
  lines: InvoiceLine[];
  issuedAt: string;
  paidAt: string | null;
};
