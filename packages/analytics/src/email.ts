import { isReportEmailLiveAllowed, type AnalyticsEnv } from "./gates";
import type { ReportSnapshot } from "./types";

export type ReportRecipient = {
  email: string;
  userId: string;
  organizationId: string;
  suppressed: boolean;
};

export type DeliveryRecord = {
  deliveryId: string;
  organizationId: string;
  reportId: string;
  recipientUserId: string;
  status: "queued" | "sent" | "suppressed" | "denied" | "failed";
  idempotencyKey: string;
};

export type EmailTransport = (input: {
  to: string;
  from: string;
  subject: string;
  body: string;
}) => Promise<{ providerMessageId: string }>;

export type DeliverReportInput = {
  snapshot: ReportSnapshot;
  recipient: ReportRecipient;
  /** Prior delivery idempotency keys for this report+recipient */
  knownIdempotencyKeys: ReadonlySet<string>;
  transport?: EmailTransport;
};

export function reportDeliveryIdempotencyKey(reportId: string, recipientUserId: string): string {
  return `${reportId}:${recipientUserId}`;
}

/**
 * Deliver approved report to authorized recipient — fail-closed without email live gate.
 */
export async function deliverScheduledReport(
  input: DeliverReportInput,
  env: AnalyticsEnv = process.env,
): Promise<DeliveryRecord> {
  const { snapshot, recipient } = input;
  const idempotencyKey = reportDeliveryIdempotencyKey(snapshot.id, recipient.userId);

  if (recipient.organizationId !== snapshot.organizationId) {
    return {
      deliveryId: `deny_${idempotencyKey}`,
      organizationId: snapshot.organizationId,
      reportId: snapshot.id,
      recipientUserId: recipient.userId,
      status: "denied",
      idempotencyKey,
    };
  }

  if (recipient.suppressed) {
    return {
      deliveryId: `sup_${idempotencyKey}`,
      organizationId: snapshot.organizationId,
      reportId: snapshot.id,
      recipientUserId: recipient.userId,
      status: "suppressed",
      idempotencyKey,
    };
  }

  if (input.knownIdempotencyKeys.has(idempotencyKey)) {
    return {
      deliveryId: `idem_${idempotencyKey}`,
      organizationId: snapshot.organizationId,
      reportId: snapshot.id,
      recipientUserId: recipient.userId,
      status: "sent",
      idempotencyKey,
    };
  }

  if (!isReportEmailLiveAllowed(env)) {
    return {
      deliveryId: `gate_${idempotencyKey}`,
      organizationId: snapshot.organizationId,
      reportId: snapshot.id,
      recipientUserId: recipient.userId,
      status: "denied",
      idempotencyKey,
    };
  }

  if (!input.transport) {
    return {
      deliveryId: `fail_${idempotencyKey}`,
      organizationId: snapshot.organizationId,
      reportId: snapshot.id,
      recipientUserId: recipient.userId,
      status: "failed",
      idempotencyKey,
    };
  }

  try {
    await input.transport({
      to: recipient.email,
      from: env.GROWEXA_EMAIL_FROM!.trim(),
      subject: `Growexa weekly report ${snapshot.periodKey}`,
      body: `Report ${snapshot.id} generated at ${snapshot.generatedAt}. Sources: ${snapshot.sourceLabels.join(", ")}`,
    });
    return {
      deliveryId: `sent_${idempotencyKey}`,
      organizationId: snapshot.organizationId,
      reportId: snapshot.id,
      recipientUserId: recipient.userId,
      status: "sent",
      idempotencyKey,
    };
  } catch {
    return {
      deliveryId: `fail_${idempotencyKey}`,
      organizationId: snapshot.organizationId,
      reportId: snapshot.id,
      recipientUserId: recipient.userId,
      status: "failed",
      idempotencyKey,
    };
  }
}
