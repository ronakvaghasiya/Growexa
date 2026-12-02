/**
 * Fail-closed analytics provider gates.
 * Live GA4 / Meta insights / report email require credentials + explicit flags — never invent secrets.
 */

export type AnalyticsEnv = Record<string, string | undefined>;

export type AnalyticsGateStatus = {
  ga4Configured: boolean;
  ga4LiveAllowed: boolean;
  metaInsightsConfigured: boolean;
  metaInsightsLiveAllowed: boolean;
  reportEmailConfigured: boolean;
  reportEmailLiveAllowed: boolean;
  reasons: string[];
};

function truthy(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "approved";
}

export function isGa4Configured(env: AnalyticsEnv = process.env): boolean {
  return Boolean(
    env.GA4_PROPERTY_ID?.trim() &&
      (env.GA4_SERVICE_ACCOUNT_JSON?.trim() || env.GOOGLE_APPLICATION_CREDENTIALS?.trim()),
  );
}

export function isGa4LiveAllowed(env: AnalyticsEnv = process.env): boolean {
  return isGa4Configured(env) && truthy(env.GROWEXA_GA4_LIVE);
}

export function isMetaInsightsConfigured(env: AnalyticsEnv = process.env): boolean {
  return Boolean(env.META_APP_ID?.trim() && env.META_APP_SECRET?.trim());
}

export function isMetaInsightsLiveAllowed(env: AnalyticsEnv = process.env): boolean {
  return (
    isMetaInsightsConfigured(env) &&
    (env.META_APP_REVIEW_STATUS === "approved" || truthy(env.GROWEXA_META_INSIGHTS_LIVE))
  );
}

export function isReportEmailConfigured(env: AnalyticsEnv = process.env): boolean {
  return Boolean(env.RESEND_API_KEY?.trim() && env.GROWEXA_EMAIL_FROM?.trim());
}

export function isReportEmailLiveAllowed(env: AnalyticsEnv = process.env): boolean {
  return isReportEmailConfigured(env) && truthy(env.GROWEXA_ANALYTICS_EMAIL_LIVE);
}

export function evaluateAnalyticsGates(env: AnalyticsEnv = process.env): AnalyticsGateStatus {
  const reasons: string[] = [];
  const ga4Configured = isGa4Configured(env);
  const ga4LiveAllowed = isGa4LiveAllowed(env);
  const metaInsightsConfigured = isMetaInsightsConfigured(env);
  const metaInsightsLiveAllowed = isMetaInsightsLiveAllowed(env);
  const reportEmailConfigured = isReportEmailConfigured(env);
  const reportEmailLiveAllowed = isReportEmailLiveAllowed(env);

  if (!ga4Configured) reasons.push("GA4_PROPERTY_ID / credentials missing");
  else if (!ga4LiveAllowed) reasons.push("GROWEXA_GA4_LIVE not enabled");
  if (!metaInsightsConfigured) reasons.push("META_APP_ID/SECRET missing for insights");
  else if (!metaInsightsLiveAllowed) reasons.push("Meta insights live flag / App Review pending");
  if (!reportEmailConfigured) reasons.push("RESEND_API_KEY / GROWEXA_EMAIL_FROM missing");
  else if (!reportEmailLiveAllowed) reasons.push("GROWEXA_ANALYTICS_EMAIL_LIVE not enabled");

  return {
    ga4Configured,
    ga4LiveAllowed,
    metaInsightsConfigured,
    metaInsightsLiveAllowed,
    reportEmailConfigured,
    reportEmailLiveAllowed,
    reasons,
  };
}
