import { decryptToken, encryptToken, redactSecrets, type EncryptedBlob } from "./crypto";

export type CredentialEnvelope = EncryptedBlob & {
  provider: string;
  createdAt: number;
  rotatedAt: number | null;
};

export type KeyRing = Record<string, string>;

/**
 * Encrypt provider credentials with a named key version.
 * Keys stay server-only — never return plaintext to clients.
 */
export function sealCredential(input: {
  plaintext: string;
  provider: string;
  keyRing: KeyRing;
  keyVersion: string;
  now?: number;
}): CredentialEnvelope {
  const hexKey = input.keyRing[input.keyVersion];
  if (!hexKey) throw new Error("encryption_key_missing");
  const sealed = encryptToken(input.plaintext, hexKey, input.keyVersion);
  const now = input.now ?? Date.now();
  return {
    ...sealed,
    provider: input.provider,
    createdAt: now,
    rotatedAt: null,
  };
}

export function openCredential(envelope: CredentialEnvelope, keyRing: KeyRing): string {
  const version = envelope.keyVersion ?? "v1";
  const hexKey = keyRing[version];
  if (!hexKey) throw new Error("encryption_key_missing");
  return decryptToken(envelope, hexKey);
}

/**
 * Re-encrypt under a new key version. Old key must remain until all rows rotated.
 */
export function rotateCredential(
  envelope: CredentialEnvelope,
  keyRing: KeyRing,
  nextVersion: string,
  now = Date.now(),
): CredentialEnvelope {
  const plaintext = openCredential(envelope, keyRing);
  try {
    const next = sealCredential({
      plaintext,
      provider: envelope.provider,
      keyRing,
      keyVersion: nextVersion,
      now: envelope.createdAt,
    });
    return { ...next, rotatedAt: now };
  } finally {
    // plaintext is a local — GC; do not log
  }
}

/** Safe diagnostic view — never includes ciphertext contents in logs via redact. */
export function credentialAuditView(envelope: CredentialEnvelope): Record<string, unknown> {
  return redactSecrets({
    provider: envelope.provider,
    keyVersion: envelope.keyVersion ?? "v1",
    createdAt: envelope.createdAt,
    rotatedAt: envelope.rotatedAt,
    ciphertext: envelope.ciphertext,
    iv: envelope.iv,
    tag: envelope.tag,
  }) as Record<string, unknown>;
}

/**
 * Recovery notes (ops):
 * 1. Keep previous key versions in secret store until rotateCredential covers all rows.
 * 2. Lost current key → cannot decrypt; restore key from backup / KMS, not from ciphertext.
 * 3. Never commit key hex; use env `*_TOKEN_ENCRYPTION_KEY` or vault.
 */
export const CREDENTIAL_RECOVERY_NOTES = [
  "Retain prior key versions until all envelopes report the new keyVersion.",
  "If the active key is lost, restore from secret-store backup — ciphertext alone is unrecoverable.",
  "Never log openCredential output; use credentialAuditView for diagnostics.",
] as const;
