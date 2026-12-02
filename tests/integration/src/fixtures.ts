/**
 * Deterministic in-memory fixtures for contract tests.
 * No production credentials or live provider calls.
 */

export const ORG_A = "11111111-1111-4111-8111-111111111111";
export const ORG_B = "22222222-2222-4222-8222-222222222222";
export const USER_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
export const USER_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

export type FixtureStore = {
  leads: Array<{ id: string; organizationId: string; email: string }>;
  events: string[];
  rolledBack: boolean;
};

export function createFixtureStore(): FixtureStore {
  return {
    leads: [
      { id: "lead-a1", organizationId: ORG_A, email: "a@example.com" },
      { id: "lead-b1", organizationId: ORG_B, email: "b@example.com" },
    ],
    events: [],
    rolledBack: false,
  };
}

/** Simulated transactional write with explicit rollback on failure. */
export function transactionalInsert(
  store: FixtureStore,
  lead: { id: string; organizationId: string; email: string },
  shouldFail: boolean,
): { ok: true } | { ok: false; errorCode: "forced_failure" | "duplicate" } {
  const snapshot = structuredClone(store.leads);
  if (store.leads.some((l) => l.id === lead.id)) {
    return { ok: false, errorCode: "duplicate" };
  }
  store.leads.push(lead);
  store.events.push(`insert:${lead.id}`);
  if (shouldFail) {
    store.leads = snapshot;
    store.rolledBack = true;
    store.events.push(`rollback:${lead.id}`);
    return { ok: false, errorCode: "forced_failure" };
  }
  return { ok: true };
}
