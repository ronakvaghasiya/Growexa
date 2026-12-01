import assert from "node:assert/strict";
import test from "node:test";
import { createMemoryCreditStore } from "./credits";

test("rejects insufficient balance", () => {
  const store = createMemoryCreditStore([{ organizationId: "org1", balance: 1, reserved: 0 }]);
  const result = store.reserve("org1", 2, "idem-1");
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "insufficient_balance");
});

test("reserve settle is idempotent and deducts", () => {
  const store = createMemoryCreditStore([{ organizationId: "org1", balance: 10, reserved: 0 }]);
  const reserved = store.reserve("org1", 3, "r1");
  assert.equal(reserved.ok, true);
  if (!reserved.ok) return;
  const again = store.reserve("org1", 3, "r1");
  assert.equal(again.ok, true);
  const settled = store.settle("org1", reserved.value.reservationId, "s1");
  assert.equal(settled.ok, true);
  const settledAgain = store.settle("org1", reserved.value.reservationId, "s1");
  assert.equal(settledAgain.ok, true);
  assert.equal(store.getAccount("org1").balance, 7);
  assert.equal(store.getAccount("org1").reserved, 0);
});

test("release failed reservation restores available credits", () => {
  const store = createMemoryCreditStore([{ organizationId: "org1", balance: 5, reserved: 0 }]);
  const reserved = store.reserve("org1", 2, "r2");
  assert.equal(reserved.ok, true);
  if (!reserved.ok) return;
  const released = store.release("org1", reserved.value.reservationId, "rel1");
  assert.equal(released.ok, true);
  assert.equal(store.getAccount("org1").balance, 5);
  assert.equal(store.getAccount("org1").reserved, 0);
});

test("tenant accounts stay isolated", () => {
  const store = createMemoryCreditStore([
    { organizationId: "a", balance: 4, reserved: 0 },
    { organizationId: "b", balance: 1, reserved: 0 },
  ]);
  const r = store.reserve("a", 3, "x");
  assert.equal(r.ok, true);
  assert.equal(store.getAccount("b").balance, 1);
  assert.equal(store.getAccount("b").reserved, 0);
});
