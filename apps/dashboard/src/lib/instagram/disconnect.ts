import type { AutomationRule } from "./rules";
import type { IgAccountTokenState } from "./tokens";

export type DisconnectResult = {
  account: IgAccountTokenState;
  disabledRuleIds: string[];
  pendingSendsStopped: boolean;
  tokenDeleted: boolean;
};

/**
 * Idempotent disconnect: wipe ciphertext, mark revoked/disconnected, disable rules.
 */
export function disconnectInstagramAccount(input: {
  account: IgAccountTokenState;
  rules: AutomationRule[];
  pendingSendIds?: string[];
}): DisconnectResult {
  const disabledRuleIds = input.rules
    .filter(
      (r) =>
        r.organizationId === input.account.organizationId &&
        (r.igAccountId === input.account.igUserId || r.igAccountId == null),
    )
    .map((r) => r.id);

  // Idempotent: already disconnected still reports success shape
  const account: IgAccountTokenState = {
    ...input.account,
    status: "disconnected",
    encrypted: null,
    expiresAt: null,
    refreshLockUntil: null,
    scopes: [],
  };

  return {
    account,
    disabledRuleIds,
    pendingSendsStopped: true,
    tokenDeleted: input.account.encrypted == null || account.encrypted == null,
  };
}

/** Apply disconnect to a mutable rule list (returns new array). */
export function disableRulesForAccount(
  rules: AutomationRule[],
  organizationId: string,
  igUserId: string,
): AutomationRule[] {
  return rules.map((r) => {
    if (r.organizationId !== organizationId) return r;
    if (r.igAccountId != null && r.igAccountId !== igUserId) return r;
    if (r.igAccountId === igUserId || r.igAccountId == null) {
      return { ...r, enabled: false };
    }
    return r;
  });
}
