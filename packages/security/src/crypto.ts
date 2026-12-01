import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export function sha256Hex(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

export function hmacSha256Hex(secret: string, body: string | Buffer): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}

/** Constant-time hex compare; false on length/format mismatch. */
export function safeEqualHex(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a, "hex");
    const bb = Buffer.from(b, "hex");
    if (ba.length !== bb.length || ba.length === 0) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

/** Constant-time UTF-8 string compare (pads shorter side — length still leaks). */
export function safeEqualString(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) {
    const max = Math.max(ba.length, bb.length, 1);
    const padA = Buffer.alloc(max);
    const padB = Buffer.alloc(max);
    ba.copy(padA);
    bb.copy(padB);
    timingSafeEqual(padA, padB);
    return false;
  }
  if (ba.length === 0) return true;
  return timingSafeEqual(ba, bb);
}

export function parseEncryptionKey(hexKey: string): Buffer {
  if (!/^[0-9a-fA-F]{64}$/.test(hexKey)) {
    throw new Error("invalid_encryption_key");
  }
  return Buffer.from(hexKey, "hex");
}

export type EncryptedBlob = {
  ciphertext: string;
  iv: string;
  tag: string;
  /** Key version for rotation (defaults to "v1"). */
  keyVersion?: string;
};

/** @deprecated Prefer EncryptedBlob — alias for IG/WA token shapes. */
export type EncryptedToken = EncryptedBlob;

/** AES-256-GCM — ciphertext/iv/tag as hex. Never log plaintext. */
export function encryptToken(plaintext: string, hexKey: string, keyVersion = "v1"): EncryptedBlob {
  const key = parseEncryptionKey(hexKey);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: enc.toString("hex"),
    iv: iv.toString("hex"),
    tag: tag.toString("hex"),
    keyVersion,
  };
}

export function decryptToken(parts: EncryptedBlob, hexKey: string): string {
  const key = parseEncryptionKey(hexKey);
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(parts.iv, "hex"));
  decipher.setAuthTag(Buffer.from(parts.tag, "hex"));
  const dec = Buffer.concat([
    decipher.update(Buffer.from(parts.ciphertext, "hex")),
    decipher.final(),
  ]);
  return dec.toString("utf8");
}

/** Redact secrets from log-ish objects. */
export function redactSecrets(value: unknown): unknown {
  if (typeof value === "string") {
    if (value.length > 12 && /token|secret|key|bearer/i.test(value)) return "[redacted]";
    return value;
  }
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (/token|secret|password|authorization|ciphertext|api[_-]?key/i.test(k)) {
        out[k] = "[redacted]";
      } else {
        out[k] = redactSecrets(v);
      }
    }
    return out;
  }
  return value;
}
