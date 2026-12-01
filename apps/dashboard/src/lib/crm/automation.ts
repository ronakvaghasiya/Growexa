import { hmacSha256Hex, sha256Hex } from "./lead-webhook";

export type AutomationDispatchInput = {
  organizationId: string;
  workflowKey: string;
  payload: Record<string, unknown>;
};

export type AutomationDispatchResult =
  | { ok: true; status: "sent" | "replayed"; requestHash: string }
  | {
      ok: false;
      status: "gated" | "denied" | "failed";
      error: string;
      errorCode: string;
      requestHash: string;
    };

/** Approved workflow keys for pilot — others denied. */
export const APPROVED_WORKFLOW_KEYS = new Set(["lead_created", "lead_stage_changed", "follow_up_due"]);

type EnvMap = Record<string, string | undefined>;

export function isN8nConfigured(env: EnvMap = process.env): boolean {
  return Boolean(env.N8N_LEAD_WEBHOOK_URL && env.N8N_LEAD_WEBHOOK_SECRET);
}

export function buildAutomationRequestHash(input: AutomationDispatchInput): string {
  return sha256Hex(
    JSON.stringify({
      organizationId: input.organizationId,
      workflowKey: input.workflowKey,
      payload: input.payload,
    }),
  );
}

export async function dispatchN8nLeadWorkflow(
  input: AutomationDispatchInput,
  opts?: {
    env?: EnvMap;
    fetchImpl?: typeof fetch;
    /** When true, skip network — used for dummy-data / sandbox tests */
    dryRun?: boolean;
    alreadyDispatched?: boolean;
  },
): Promise<AutomationDispatchResult> {
  const requestHash = buildAutomationRequestHash(input);

  if (!APPROVED_WORKFLOW_KEYS.has(input.workflowKey)) {
    return {
      ok: false,
      status: "denied",
      error: "Workflow not on approved list",
      errorCode: "license_gate",
      requestHash,
    };
  }

  if (opts?.alreadyDispatched) {
    return { ok: true, status: "replayed", requestHash };
  }

  const env = opts?.env ?? process.env;
  if (!isN8nConfigured(env)) {
    return {
      ok: false,
      status: "gated",
      error: "n8n lead workflows gated — N8N_LEAD_WEBHOOK_URL/SECRET missing",
      errorCode: "missing_key",
      requestHash,
    };
  }

  if (opts?.dryRun) {
    return { ok: true, status: "sent", requestHash };
  }

  const body = JSON.stringify({
    workflowKey: input.workflowKey,
    organizationId: input.organizationId,
    payload: input.payload,
  });
  const signature = hmacSha256Hex(env.N8N_LEAD_WEBHOOK_SECRET!, body);
  const fetchImpl = opts?.fetchImpl ?? fetch;

  try {
    const res = await fetchImpl(env.N8N_LEAD_WEBHOOK_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Growexa-Signature": `sha256=${signature}`,
      },
      body,
    });
    if (!res.ok) {
      return {
        ok: false,
        status: "failed",
        error: `Webhook HTTP ${res.status}`,
        errorCode: "provider_error",
        requestHash,
      };
    }
    return { ok: true, status: "sent", requestHash };
  } catch {
    return {
      ok: false,
      status: "failed",
      error: "Webhook error",
      errorCode: "provider_error",
      requestHash,
    };
  }
}
