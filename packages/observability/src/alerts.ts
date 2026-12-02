import { redactValue } from "./redact";

export type AlertSeverity = "info" | "warning" | "error" | "critical";

export type AlertEvent = {
  source: string;
  severity: AlertSeverity;
  message: string;
  /** Must never contain secrets — redacted before emit. */
  context?: Record<string, unknown>;
};

export type AlertSink = {
  name: string;
  emit: (event: AlertEvent) => Promise<{ delivered: boolean; reason?: string }>;
};

/** Fail-closed: no DSN → no network. Used for unit tests and local dry-runs. */
export function createNoopAlertSink(): AlertSink {
  return {
    name: "noop",
    async emit() {
      return { delivered: false, reason: "noop_sink" };
    },
  };
}

/**
 * Console sink for staging dry-runs. Redacts PII/secrets before print.
 * Never use for production secrets or customer payloads.
 */
export function createConsoleAlertSink(): AlertSink {
  return {
    name: "console",
    async emit(event) {
      const safe = {
        source: event.source,
        severity: event.severity,
        message: event.message,
        context: event.context ? redactValue(event.context) : undefined,
      };
      console.info("[growexa-alert]", JSON.stringify(safe));
      return { delivered: true };
    },
  };
}

/**
 * External APM (e.g. Sentry) stays gated until DSN is provisioned in host secrets.
 * Inventing a DSN is forbidden — returns undelivered with explicit reason.
 */
export function createExternalAlertSink(dsn: string | undefined): AlertSink {
  if (!dsn || !dsn.trim()) {
    return {
      name: "external_unconfigured",
      async emit() {
        return { delivered: false, reason: "missing_dsn" };
      },
    };
  }
  return {
    name: "external_configured_stub",
    async emit(event) {
      // Wire real SDK only after owner approval + secret store DSN.
      void redactValue(event);
      return { delivered: false, reason: "sdk_not_wired_pending_approval" };
    },
  };
}

export async function dispatchAlert(
  sinks: AlertSink[],
  event: AlertEvent,
): Promise<{ delivered: boolean; results: Array<{ sink: string; delivered: boolean; reason?: string }> }> {
  const safeEvent: AlertEvent = {
    ...event,
    context: event.context
      ? (redactValue(event.context) as Record<string, unknown>)
      : undefined,
  };
  const results = [];
  for (const sink of sinks) {
    const result = await sink.emit(safeEvent);
    results.push({ sink: sink.name, ...result });
  }
  return {
    delivered: results.some((r) => r.delivered),
    results,
  };
}
