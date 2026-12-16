import assert from "node:assert/strict";
import test from "node:test";
import { loadPricingCatalog } from "./pricing-catalog";

test("loadPricingCatalog falls back to static On inquiry without inventing amounts", async () => {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const catalog = await loadPricingCatalog();
  assert.equal(catalog.source, "static");
  assert.equal(catalog.anyPricesApproved, false);
  assert.ok(catalog.plans.length >= 3);
  for (const plan of catalog.plans) {
    assert.equal(plan.monthlyDisplay, "On inquiry");
    assert.equal(plan.yearlyDisplay, "On inquiry");
  }
  assert.match(catalog.disclaimer, /inquiry|approved/i);

  if (prevUrl) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
  if (prevKey) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
});
