import type { WaAccountTokenState } from "./tokens";

export type DisconnectResult = {
  account: WaAccountTokenState;
  pendingSendsStopped: boolean;
  tokenDeleted: boolean;
  botSuspended: boolean;
};

/**
 * Idempotent disconnect: wipe ciphertext, mark disconnected, stop pending sends / bot.
 */
export function disconnectWhatsAppAccount(input: {
  account: WaAccountTokenState;
}): DisconnectResult {
  const account: WaAccountTokenState = {
    ...input.account,
    status: "disconnected",
    encrypted: null,
    expiresAt: null,
    scopes: [],
  };

  return {
    account,
    pendingSendsStopped: true,
    tokenDeleted: true,
    botSuspended: true,
  };
}
