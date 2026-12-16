import assert from "node:assert/strict";
import test from "node:test";
import { canAccessPath, filterNavForWorkspace, groupNavBySection } from "./nav";

test("agency member sees leads but not clients", () => {
  const nav = filterNavForWorkspace({
    orgType: "agency",
    orgRole: "member",
    emailVerified: true,
  });
  const ids = nav.map((n) => n.id);
  assert.ok(ids.includes("leads"));
  assert.ok(ids.includes("overview"));
  assert.ok(!ids.includes("clients"));
  assert.ok(!ids.includes("creator-overview"));
  const leads = nav.find((n) => n.id === "leads");
  assert.equal(leads?.locked, false);
});

test("agency admin sees clients unlocked when agencyClientsLive is on", () => {
  const nav = filterNavForWorkspace({
    orgType: "agency",
    orgRole: "admin",
    emailVerified: true,
  });
  const clients = nav.find((n) => n.id === "clients");
  assert.ok(clients);
  assert.equal(clients?.locked, false);
  const analytics = nav.find((n) => n.id === "analytics");
  assert.ok(analytics);
  assert.equal(analytics?.locked, false);
  assert.ok(nav.find((n) => n.id === "agency-dashboard"));
  assert.ok(nav.find((n) => n.id === "agency-reports"));
  assert.ok(nav.find((n) => n.id === "agency-branding"));
  assert.equal(nav.find((n) => n.id === "agency-dashboard")?.section, "agency");
  assert.equal(nav.find((n) => n.id === "leads")?.section, "crm");
});

test("creator nav excludes lead CRM", () => {
  const nav = filterNavForWorkspace({
    orgType: "creator",
    orgRole: "owner",
    emailVerified: true,
  });
  const ids = nav.map((n) => n.id);
  assert.ok(ids.includes("creator-overview"));
  assert.ok(ids.includes("creator-studio"));
  assert.ok(!ids.includes("leads"));
  assert.equal(nav.find((n) => n.id === "creator-studio")?.locked, false);
  // Batch I — reads unlock nav; marketplaceLive / campaignsLive still false
  assert.equal(nav.find((n) => n.id === "creator-collabs")?.locked, false);
  assert.equal(nav.find((n) => n.id === "creator-profile")?.locked, false);
  assert.equal(nav.find((n) => n.id === "creator-earnings")?.locked, false);
});

test("brand marketplace nav unlocks via marketplaceReadsLive without marketplaceLive", () => {
  const nav = filterNavForWorkspace({
    orgType: "brand",
    orgRole: "owner",
    emailVerified: true,
  });
  assert.equal(nav.find((n) => n.id === "brand-discover")?.locked, false);
  assert.equal(nav.find((n) => n.id === "brand-shortlist")?.locked, false);
});

test("campaign nav unlocks via campaignsReadsLive without campaignsLive", () => {
  const brand = filterNavForWorkspace({
    orgType: "brand",
    orgRole: "owner",
    emailVerified: true,
  });
  assert.equal(brand.find((n) => n.id === "brand-campaigns")?.locked, false);

  const creator = filterNavForWorkspace({
    orgType: "creator",
    orgRole: "owner",
    emailVerified: true,
  });
  assert.equal(creator.find((n) => n.id === "creator-campaigns")?.locked, false);
});

test("regional media nav unlocks via regionalMediaReadsLive without regionalMediaLive", () => {
  const brand = filterNavForWorkspace({
    orgType: "brand",
    orgRole: "owner",
    emailVerified: true,
  });
  assert.equal(brand.find((n) => n.id === "brand-regional-media")?.locked, false);

  const agency = filterNavForWorkspace({
    orgType: "agency",
    orgRole: "admin",
    emailVerified: true,
  });
  assert.equal(agency.find((n) => n.id === "agency-regional-media")?.locked, false);
  assert.equal(agency.find((n) => n.id === "media-owner")?.locked, false);
});

test("brand cannot access creator routes", () => {
  assert.equal(
    canAccessPath("/app/creator", {
      orgType: "brand",
      orgRole: "owner",
      emailVerified: true,
    }),
    false,
  );
  assert.equal(
    canAccessPath("/app/brand", {
      orgType: "brand",
      orgRole: "owner",
      emailVerified: true,
    }),
    true,
  );
});

test("creator and brand may land on /app for role-home bounce", () => {
  assert.equal(
    canAccessPath("/app", { orgType: "creator", orgRole: "owner", emailVerified: true }),
    true,
  );
  assert.equal(
    canAccessPath("/app", { orgType: "brand", orgRole: "owner", emailVerified: true }),
    true,
  );
});

test("business member denied automation manage routes", () => {
  assert.equal(
    canAccessPath("/app/automation", {
      orgType: "business",
      orgRole: "member",
      emailVerified: true,
    }),
    false,
  );
  assert.equal(
    canAccessPath("/app/leads", {
      orgType: "business",
      orgRole: "member",
      emailVerified: true,
    }),
    true,
  );
});

test("unverified principal still filtered by permission helper via empty manage", () => {
  const nav = filterNavForWorkspace({
    orgType: "agency",
    orgRole: "admin",
    emailVerified: false,
  });
  assert.ok(!nav.some((n) => n.id === "clients"));
});

test("groupNavBySection keeps CRM then Agency order for agency admin", () => {
  const nav = filterNavForWorkspace({
    orgType: "agency",
    orgRole: "admin",
    emailVerified: true,
  });
  const groups = groupNavBySection(nav);
  const labels = groups.map((g) => g.section);
  assert.ok(labels.includes("workspace"));
  assert.ok(labels.includes("crm"));
  assert.ok(labels.includes("agency"));
  assert.ok(labels.indexOf("crm") < labels.indexOf("agency"));
  assert.equal(groups.find((g) => g.section === "account")?.items[0]?.id, "help");
  assert.ok(
    groups.find((g) => g.section === "account")?.items.some((i) => i.id === "settings"),
  );
});
