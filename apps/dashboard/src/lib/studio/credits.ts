/**
 * Atomic credit reserve / settle / release (SCRUM-161).
 * Pure engine for tests; DB adapter for tenant-scoped persistence.
 */

export type CreditAccount = {
  organizationId: string;
  balance: number;
  reserved: number;
};

export type CreditTxType = "grant" | "reserve" | "settle" | "release";

export type CreditTx = {
  id: string;
  organizationId: string;
  type: CreditTxType;
  amount: number;
  idempotencyKey: string;
  reservationId: string | null;
  createdAt: string;
};

export type CreditEngineError =
  | "insufficient_balance"
  | "unknown_reservation"
  | "already_settled"
  | "already_released"
  | "duplicate_idempotency"
  | "invalid_amount";

export type CreditResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: CreditEngineError };

function available(account: CreditAccount): number {
  return account.balance - account.reserved;
}

export function createMemoryCreditStore(seed: CreditAccount[] = []) {
  const accounts = new Map<string, CreditAccount>();
  const txs: CreditTx[] = [];
  const byIdempotency = new Map<string, CreditTx>();
  const reservations = new Map<
    string,
    { organizationId: string; amount: number; status: "reserved" | "settled" | "released" }
  >();

  for (const a of seed) {
    accounts.set(a.organizationId, { ...a });
  }

  function ensure(orgId: string): CreditAccount {
    let a = accounts.get(orgId);
    if (!a) {
      a = { organizationId: orgId, balance: 0, reserved: 0 };
      accounts.set(orgId, a);
    }
    return a;
  }

  function pushTx(
    organizationId: string,
    type: CreditTxType,
    amount: number,
    idempotencyKey: string,
    reservationId: string | null,
  ): CreditTx {
    const tx: CreditTx = {
      id: `tx_${txs.length + 1}`,
      organizationId,
      type,
      amount,
      idempotencyKey,
      reservationId,
      createdAt: new Date().toISOString(),
    };
    txs.push(tx);
    byIdempotency.set(`${organizationId}:${idempotencyKey}`, tx);
    return tx;
  }

  return {
    getAccount(organizationId: string): CreditAccount {
      return { ...ensure(organizationId) };
    },
    grant(
      organizationId: string,
      amount: number,
      idempotencyKey: string,
    ): CreditResult<CreditAccount> {
      if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: "invalid_amount" };
      const existing = byIdempotency.get(`${organizationId}:${idempotencyKey}`);
      if (existing) {
        return { ok: true, value: this.getAccount(organizationId) };
      }
      const a = ensure(organizationId);
      a.balance += amount;
      pushTx(organizationId, "grant", amount, idempotencyKey, null);
      return { ok: true, value: { ...a } };
    },
    reserve(
      organizationId: string,
      amount: number,
      idempotencyKey: string,
    ): CreditResult<{ account: CreditAccount; reservationId: string }> {
      if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: "invalid_amount" };
      const existing = byIdempotency.get(`${organizationId}:${idempotencyKey}`);
      if (existing?.reservationId) {
        const res = reservations.get(existing.reservationId);
        if (res) {
          return {
            ok: true,
            value: { account: this.getAccount(organizationId), reservationId: existing.reservationId },
          };
        }
      }
      const a = ensure(organizationId);
      if (available(a) < amount) return { ok: false, error: "insufficient_balance" };
      a.reserved += amount;
      const reservationId = `res_${reservations.size + 1}`;
      reservations.set(reservationId, { organizationId, amount, status: "reserved" });
      pushTx(organizationId, "reserve", amount, idempotencyKey, reservationId);
      return { ok: true, value: { account: { ...a }, reservationId } };
    },
    settle(
      organizationId: string,
      reservationId: string,
      idempotencyKey: string,
    ): CreditResult<CreditAccount> {
      const existing = byIdempotency.get(`${organizationId}:${idempotencyKey}`);
      if (existing) return { ok: true, value: this.getAccount(organizationId) };

      const res = reservations.get(reservationId);
      if (!res || res.organizationId !== organizationId) {
        return { ok: false, error: "unknown_reservation" };
      }
      if (res.status === "settled") return { ok: false, error: "already_settled" };
      if (res.status === "released") return { ok: false, error: "already_released" };

      const a = ensure(organizationId);
      a.reserved -= res.amount;
      a.balance -= res.amount;
      res.status = "settled";
      pushTx(organizationId, "settle", res.amount, idempotencyKey, reservationId);
      return { ok: true, value: { ...a } };
    },
    release(
      organizationId: string,
      reservationId: string,
      idempotencyKey: string,
    ): CreditResult<CreditAccount> {
      const existing = byIdempotency.get(`${organizationId}:${idempotencyKey}`);
      if (existing) return { ok: true, value: this.getAccount(organizationId) };

      const res = reservations.get(reservationId);
      if (!res || res.organizationId !== organizationId) {
        return { ok: false, error: "unknown_reservation" };
      }
      if (res.status === "released") return { ok: false, error: "already_released" };
      if (res.status === "settled") return { ok: false, error: "already_settled" };

      const a = ensure(organizationId);
      a.reserved -= res.amount;
      res.status = "released";
      pushTx(organizationId, "release", res.amount, idempotencyKey, reservationId);
      return { ok: true, value: { ...a } };
    },
    listTx(organizationId: string): CreditTx[] {
      return txs.filter((t) => t.organizationId === organizationId);
    },
  };
}

export type MemoryCreditStore = ReturnType<typeof createMemoryCreditStore>;
