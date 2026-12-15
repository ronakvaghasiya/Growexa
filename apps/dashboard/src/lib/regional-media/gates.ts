/**
 * Fail-closed regional media gates.
 * Live directory / bookings / import require explicit flags — never invent inventory.
 */

export type RegionalMediaEnv = Record<string, string | undefined>;

export type RegionalMediaGateStatus = {
  /** App FEATURE_FLAGS.regionalMediaLive (or env override) */
  regionalMediaLiveFlag: boolean;
  /** Batch I — directory/page reads without claiming live regional media */
  regionalMediaReadsFlag: boolean;
  /** Batch K — local schema registration / fixture import */
  localCatalogWritesFlag: boolean;
  /** Live directory / booking / import claims */
  directoryLiveAllowed: boolean;
  /** Schema-backed directory reads / honest empties */
  directoryReadAllowed: boolean;
  /** Owner registration / service mutations */
  registrationAllowed: boolean;
  /** Booking mutations */
  bookingsAllowed: boolean;
  /** Authorized import pipeline */
  importAllowed: boolean;
  /** Payment before provider stays denied */
  paymentsAllowed: boolean;
  reasons: string[];
};

function truthy(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "approved";
}

export function evaluateRegionalMediaGates(input: {
  regionalMediaLive: boolean;
  regionalMediaReads?: boolean;
  localCatalogWrites?: boolean;
  env?: RegionalMediaEnv;
}): RegionalMediaGateStatus {
  const env = input.env ?? process.env;
  const regionalMediaLiveFlag =
    input.regionalMediaLive || truthy(env.GROWEXA_REGIONAL_MEDIA_LIVE);
  const regionalMediaReadsFlag =
    Boolean(input.regionalMediaReads) || truthy(env.GROWEXA_REGIONAL_MEDIA_READS_LIVE);
  const localCatalogWritesFlag =
    Boolean(input.localCatalogWrites) || truthy(env.GROWEXA_LOCAL_CATALOG_WRITES);
  const directoryLiveAllowed = regionalMediaLiveFlag;
  const directoryReadAllowed = regionalMediaLiveFlag || regionalMediaReadsFlag;
  const registrationAllowed = regionalMediaLiveFlag || localCatalogWritesFlag;
  const bookingsAllowed =
    regionalMediaLiveFlag && truthy(env.GROWEXA_REGIONAL_MEDIA_BOOKINGS_LIVE);
  // Authorized production import OR local fixture path (E2E / owner-supplied CSV)
  const importAllowed =
    (regionalMediaLiveFlag && truthy(env.GROWEXA_REGIONAL_MEDIA_IMPORT_LIVE)) ||
    (localCatalogWritesFlag &&
      (truthy(env.GROWEXA_REGIONAL_MEDIA_IMPORT_LIVE) ||
        truthy(env.GROWEXA_REGIONAL_MEDIA_IMPORT_FIXTURE)));
  // Payments stay off until settlement provider + GST review — never before owner accept
  const paymentsAllowed =
    bookingsAllowed &&
    truthy(env.GROWEXA_REGIONAL_MEDIA_PAYMENTS_LIVE) &&
    Boolean(env.RAZORPAY_KEY_ID?.trim());

  const reasons: string[] = [];
  if (!regionalMediaLiveFlag) {
    reasons.push("regionalMediaLive flag off — Not live — pending provider approval");
  }
  if (!bookingsAllowed) {
    reasons.push("bookings gated until GROWEXA_REGIONAL_MEDIA_BOOKINGS_LIVE");
  }
  if (!importAllowed) {
    reasons.push("import gated until authorized source + GROWEXA_REGIONAL_MEDIA_IMPORT_LIVE");
  }
  if (!paymentsAllowed) {
    reasons.push("payments gated until provider + owner accept + GST review");
  }

  return {
    regionalMediaLiveFlag,
    regionalMediaReadsFlag,
    localCatalogWritesFlag,
    directoryLiveAllowed,
    directoryReadAllowed,
    registrationAllowed,
    bookingsAllowed,
    importAllowed,
    paymentsAllowed,
    reasons,
  };
}

export function assertRegionalMediaLive(gates: RegionalMediaGateStatus): void {
  if (!gates.registrationAllowed) throw new Error("regional_media_gated");
}

export function assertBookingsAllowed(gates: RegionalMediaGateStatus): void {
  if (!gates.bookingsAllowed) throw new Error("regional_media_bookings_gated");
}

export function assertImportAllowed(gates: RegionalMediaGateStatus): void {
  if (!gates.importAllowed) throw new Error("regional_media_import_gated");
}

export function assertPaymentsAllowed(gates: RegionalMediaGateStatus): void {
  if (!gates.paymentsAllowed) throw new Error("regional_media_payments_gated");
}
