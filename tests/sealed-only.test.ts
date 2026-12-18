import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SITE } from "../src/site.config";
import { TOOLS } from "../src/lib/tool-list";
import { navGroups, phoneNav } from "../src/lib/nav";

// Sealed only (owner, 2026-12-18, DECISIONS.md): no single-card pages, no card URL ever 404s, the case link kept.

test("the site is sealed only", () => {
  assert.equal(SITE.sealedOnly, true);
});

test("the import culls every card into culled.json, so every card URL redirects", () => {
  const tcgcsv = readFileSync("src/lib/import/tcgcsv.ts", "utf8");
  assert.match(tcgcsv, /if \(SITE\.sealedOnly\) \{[\s\S]*?products\.filter\(\(p\) => p\.kind !== "sealed"\)\.map\(\(p\) => \(\{ slug: p\.slug, setId: p\.setId \}\)\)/);
  const importer = readFileSync("scripts/import-all.ts", "utf8");
  assert.match(importer, /SITE\.sealedOnly \? \[\[c\.slug, ""\] as const\]/, "a card of a set with no sealed page still gets an entry");
  const page = readFileSync("src/app/card/[slug]/page.tsx", "utf8");
  assert.match(page, /if \(set !== null\) permanentRedirect\(set \? `\/sets\/\$\{set\}` : "\/sealed"\)/);
});

test("the card hubs, card tools and card-table guides 301, and the rules stay few", async () => {
  const cfg = require("../next.config.js") as { redirects: () => Promise<{ source: string; destination: string; statusCode?: number; permanent?: boolean }[]> };
  const rules = await cfg.redirects();
  assert.ok(rules.length < 100, `${rules.length} redirect rules: keep well under Vercel's routes cap`);
  const to = (src: string) => rules.find((r) => r.source === src);
  assert.equal(to("/cards/:facet/:path*")?.destination, "/sealed");
  assert.equal(to("/cards/:facet")?.destination, "/sealed");
  for (const t of ["/tools/rising", "/tools/demand", "/tools/trade", "/tools/best-basket"]) assert.equal(to(t)?.statusCode, 301, t);
  assert.equal(to("/blog/the-first-chapter-most-valuable-cards")?.destination, "/sets/the-first-chapter");
  assert.ok(!to("/cards"), "/cards stays: it is the search page");
});

test("no navigation, tool list or sitemap points at a card page or card tool", () => {
  const hrefs = [...navGroups().flatMap((g) => g.links), ...phoneNav()].map((l) => l.href);
  assert.ok(!hrefs.includes("/cards"), "no Cards link in the nav");
  for (const t of TOOLS) assert.ok(!["/tools/rising", "/tools/demand", "/tools/trade", "/tools/best-basket"].includes(t.href), t.href);
  const sitemap = readFileSync("src/app/sitemap.ts", "utf8");
  assert.match(sitemap, /SITE\.sealedOnly \? new Set\(\["\/cards", "\/tools\/rising", "\/tools\/demand", "\/tools\/best-basket", "\/tools\/trade"\]\)/);
  const search = readFileSync("src/app/cards/page.tsx", "utf8");
  assert.match(search, /robots: \{ index: false, follow: true \}/, "/cards, the search page, is noindex");
});
