#!/usr/bin/env node
/**
 * SCRUM-91 — static audit of public website routes, links, and copy constraints.
 * Records actual checks (not assumed passes).
 */
import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "src");

const expectedRoutes = [
  "/",
  "/features",
  "/pricing",
  "/for/agencies",
  "/for/businesses",
  "/for/creators",
  "/for/brands",
  "/marketplace",
  "/about",
  "/resources",
  "/contact",
  "/faq",
  "/blog",
  "/privacy",
  "/terms",
];

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await collectFiles(full)));
    else if (/\.(tsx|ts|mjs|css)$/.test(entry.name)) files.push(full);
  }
  return files;
}

function routeFromPageFile(file) {
  const rel = path.relative(path.join(src, "app"), file).replace(/\\/g, "/");
  if (!rel.endsWith("page.tsx")) return null;
  const dir = path.dirname(rel);
  if (dir === ".") return "/";
  const segments = dir
    .split("/")
    .filter((seg) => !(seg.startsWith("(") && seg.endsWith(")")))
    .filter((seg) => !seg.startsWith("@"))
    .map((seg) => (seg.startsWith("[") ? null : seg));
  if (segments.includes(null)) return null;
  return `/${segments.join("/")}`;
}

const results = [];

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({
      name,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function main() {
  const files = await collectFiles(src);
  const pageFiles = files.filter((f) => f.endsWith("page.tsx"));
  const staticRoutes = pageFiles.map(routeFromPageFile).filter(Boolean);

  await check("all expected static routes exist as page.tsx", () => {
    for (const route of expectedRoutes) {
      assert.ok(staticRoutes.includes(route), `missing page for ${route}`);
    }
  });

  const siteTs = await readFile(path.join(src, "lib/site.ts"), "utf8");
  await check("header/footer nav hrefs are in expected route set", () => {
    const hrefs = [...siteTs.matchAll(/href:\s*"([^"]+)"/g)].map((m) => m[1]);
    for (const href of hrefs) {
      if (href.startsWith("http")) continue;
      assert.ok(expectedRoutes.includes(href), `nav href not in public set: ${href}`);
    }
  });

  const pricing = await readFile(path.join(src, "content/pricing.ts"), "utf8");
  await check("pricing config does not publish fabricated INR amounts", () => {
    assert.equal(pricing.includes("pricesApproved: false"), true);
    assert.equal(/₹\d/.test(pricing), false);
    assert.equal(/\$\d/.test(pricing), false);
    assert.ok(pricing.includes('monthlyDisplay: "On inquiry"'));
  });

  const blog = await readFile(path.join(src, "content/blog.ts"), "utf8");
  await check("blog articles array is empty (no fabricated posts)", () => {
    assert.match(blog, /export const blogArticles: BlogArticle\[\] = \[\];/);
  });

  const privacy = await readFile(path.join(src, "app/privacy/page.tsx"), "utf8");
  const terms = await readFile(path.join(src, "app/terms/page.tsx"), "utf8");
  await check("legal pages marked draft pending approval", () => {
    assert.ok(privacy.includes("Draft — pending legal approval"));
    assert.ok(terms.includes("Draft — pending legal review"));
  });

  const header = await readFile(path.join(src, "components/site-header.tsx"), "utf8");
  await check("header supports keyboard dismissal and aria menu attributes", () => {
    assert.ok(header.includes('event.key === "Escape"'));
    assert.ok(header.includes("aria-expanded"));
    assert.ok(header.includes("aria-controls"));
    assert.ok(header.includes("lg:hidden"));
    assert.ok(header.includes("hidden lg:flex"));
  });

  const faq = await readFile(path.join(src, "components/faq-accordion.tsx"), "utf8");
  await check("FAQ uses native details/summary disclosure", () => {
    assert.ok(faq.includes("<details"));
    assert.ok(faq.includes("<summary"));
  });

  const hero = await readFile(path.join(src, "components/home/signature-hero.tsx"), "utf8");
  await check("hero is brand-first with conversion CTAs", () => {
    assert.ok(hero.includes("Growexa"));
    assert.ok(hero.includes("Turn conversations into customers. Automatically."));
    assert.ok(hero.includes("Get started") || hero.includes("Book a demo"));
    assert.ok(hero.includes("Simulated"));
    assert.equal(hero.includes("Illustrative preview"), false);
  });

  const marketplace = await readFile(path.join(src, "app/marketplace/page.tsx"), "utf8");
  await check("marketplace forbids invented listings/metrics copy", () => {
    assert.ok(marketplace.includes("No invented"));
    assert.ok(marketplace.includes("Join waitlist"));
  });

  await check("layout uses shared header/footer shell", async () => {
    const layout = await readFile(path.join(src, "app/layout.tsx"), "utf8");
    assert.ok(layout.includes("SiteHeader"));
    assert.ok(layout.includes("SiteFooter"));
  });

  await check("SEO sitemap + robots modules exist", async () => {
    await stat(path.join(src, "app/sitemap.ts"));
    await stat(path.join(src, "app/robots.ts"));
  });

  await check("contact server action file exists", async () => {
    await stat(path.join(src, "app/contact/actions.ts"));
  });

  await check("health route exists for deploy probes", async () => {
    await stat(path.join(src, "app/api/health/route.ts"));
  });

  await check("root layout avoids fixed min-width that forces overflow", async () => {
    const layout = await readFile(path.join(src, "app/layout.tsx"), "utf8");
    assert.equal(/min-w-\[[1-9]\d{3,}px\]/.test(layout), false);
    assert.equal(/width:\s*[1-9]\d{3,}px/.test(layout), false);
  });

  const failed = results.filter((r) => !r.ok);
  for (const result of results) {
    const mark = result.ok ? "PASS" : "FAIL";
    console.log(`${mark}  ${result.name}${result.error ? ` — ${result.error}` : ""}`);
  }

  if (failed.length) {
    console.error(`\n${failed.length} check(s) failed`);
    process.exit(1);
  }
  console.log(`\n${results.length} checks passed`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
