import { expect, test } from "@playwright/test";
import { supabaseE2eReady } from "./helpers";

test.describe("customer dashboards", () => {
  test("health reports readiness without leaking secrets", async ({ request, baseURL }) => {
    const res = await request.get(`${baseURL}/api/health`);
    const body = await res.json();
    expect(body.service).toBe("dashboard");
    expect(JSON.stringify(body)).not.toMatch(/eyJ|service_role|anon_key/i);
    if (!supabaseE2eReady()) {
      expect([503, 200]).toContain(res.status());
    }
  });

  test("cross-tenant browser session not exercised without keys", async () => {
    test.skip(!supabaseE2eReady(), "live workspace switch needs Supabase (SCRUM-8)");
  });
});
