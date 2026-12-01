import { isMessagingEligible, type ConsentRecord } from "./consent";
import { wouldExceedCap, type CostLine, type SpendLimit, aggregateSpend } from "./costs";
import { isWhatsAppLiveSendAllowed, type MetaEnv } from "./gates";
import { evaluateWhatsAppPolicy, type WaOutboundKind } from "./policy";
import { attachEstimatedCost } from "./costs";
import type { WaMessageCategory } from "./rates";
import { assertTemplateSendable, renderTemplate, type WaTemplate } from "./templates";
import { assertTokenUsable, type WaAccountTokenState } from "./tokens";

export type SendRequest = {
  organizationId: string;
  account: WaAccountTokenState;
  waUserId: string;
  kind: WaOutboundKind;
  text?: string;
  template?: WaTemplate;
  templateVars?: Record<string, string>;
  category?: WaMessageCategory;
  userMessageAt: number | null;
  consent: ConsentRecord | null;
  costLines?: CostLine[];
  spendLimit?: SpendLimit | null;
  env?: MetaEnv;
  now?: number;
  dryRun?: boolean;
};

export type SendDecision =
  | {
      ok: true;
      status: "eligible" | "delivered";
      text: string;
      category: WaMessageCategory;
      estimatedUsd: number | null;
      errorCode?: string;
    }
  | { ok: false; errorCode: string; error: string };

/**
 * Central send eligibility — never performs live Meta HTTP unless live gates clear and dryRun=false.
 * Unsolicited always denied.
 */
export function evaluateOutboundSend(req: SendRequest): SendDecision {
  const env = req.env ?? process.env;
  const dryRun = req.dryRun !== false;
  const token = assertTokenUsable(req.account, env, req.now);

  if (req.kind === "unsolicited") {
    return { ok: false, errorCode: "unsolicited_forbidden", error: "Unsolicited messaging excluded" };
  }

  let text = req.text?.trim() ?? "";
  let category: WaMessageCategory = req.category ?? "service";

  if (req.kind === "approved_template" || req.kind === "template_outside_window") {
    if (!req.template) {
      return { ok: false, errorCode: "template_required", error: "Template required" };
    }
    const sendable = assertTemplateSendable(req.template);
    if (!sendable.ok) return sendable;
    const rendered = renderTemplate(req.template.body, req.templateVars ?? {});
    if (!rendered.ok) return rendered;
    text = rendered.text;
    category = req.template.category;
    const consent = isMessagingEligible(req.consent, { requireOptIn: category === "marketing" });
    if (!consent.eligible) {
      return {
        ok: false,
        errorCode: consent.errorCode ?? "opt_in_required",
        error: "Consent gate failed",
      };
    }
  } else {
    const consent = isMessagingEligible(req.consent);
    if (!consent.eligible) {
      return {
        ok: false,
        errorCode: consent.errorCode ?? "opted_out",
        error: "Consent gate failed",
      };
    }
  }

  if (!text) {
    return { ok: false, errorCode: "empty_message", error: "Message empty" };
  }

  const cost = attachEstimatedCost(category);
  const estimatedUsd = "estimatedUsd" in cost ? cost.estimatedUsd : null;
  if (estimatedUsd != null && req.costLines && req.spendLimit) {
    const snap = aggregateSpend(req.costLines, req.organizationId, req.spendLimit);
    if (wouldExceedCap(snap, req.spendLimit, estimatedUsd)) {
      return { ok: false, errorCode: "spend_cap", error: "Workspace spend cap exceeded" };
    }
  }

  const policy = evaluateWhatsAppPolicy({
    kind: req.kind,
    userMessageAt: req.userMessageAt,
    now: req.now,
    optedOut: req.consent?.status === "opted_out",
    hasOptIn: req.consent?.status === "opted_in",
    templateApproved: req.template?.providerStatus === "approved",
    liveSendAllowed: dryRun ? true : isWhatsAppLiveSendAllowed(env),
    accountActive: req.account.status === "connected",
    tokenUsable: token.ok,
    spendCapExceeded: false,
  });

  if (!policy.allowed) {
    if (dryRun && policy.errorCode !== "live_send_gated") {
      return { ok: false, errorCode: policy.errorCode, error: policy.error };
    }
    if (!isWhatsAppLiveSendAllowed(env)) {
      return {
        ok: true,
        status: "eligible",
        text,
        category,
        estimatedUsd,
        errorCode: "live_send_gated",
      };
    }
    return { ok: false, errorCode: policy.errorCode, error: policy.error };
  }

  if (dryRun || !isWhatsAppLiveSendAllowed(env)) {
    return {
      ok: true,
      status: "eligible",
      text,
      category,
      estimatedUsd,
      errorCode: isWhatsAppLiveSendAllowed(env) ? undefined : "live_send_gated",
    };
  }

  // Live path reserved — still no network call here without explicit transport adapter
  return {
    ok: true,
    status: "eligible",
    text,
    category,
    estimatedUsd,
    errorCode: "transport_not_wired",
  };
}
