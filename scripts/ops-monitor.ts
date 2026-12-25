// Runs in GitHub Actions every three hours (ops-monitor.yml). Each check
// returns ok / warn / fail. Every result is written to ops-status.json, which the
// workflow publishes on this repo's `ops-status` branch for Empire HQ
// (riftcompare.com/admin/hq) and the one Monday report (owner, 2026-11-02:
// "one Monday email", amber only on the dashboard). Only a FAIL fails the run,
// and a failed run is GitHub's email to the owner: red is the only thing that
// mails. Add a check here for every new scheduled job, API or limit.
import { FAMILY_DIR, FEED_FILE, familyFeeds } from "@/lib/family";
import fs from "node:fs";
import path from "node:path";
import { SITE } from "@/site.config";
import type { Meta } from "@/lib/site-types";
import { SITE_HOST } from "@/lib/site";
import { readKitFile } from "@/lib/kit-store";

type Result = { name: string; status: "ok" | "warn" | "fail"; detail: string };
const site = (process.env.NEXT_PUBLIC_SITE_URL || `https://${SITE_HOST}`).replace(/\/$/, "");
// Until the site is live (the SITE_URL repository variable is set at launch),
// the live checks warn instead of failing every three hours.
const live = !!process.env.NEXT_PUBLIC_SITE_URL;

async function check(name: string, fn: () => Promise<Omit<Result, "name">>): Promise<Result> {
  try {
    return { name, ...(await fn()) };
  } catch (e) {
    return { name, status: "fail", detail: (e as Error).message };
  }
}

async function main() {
  const meta = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/public/meta.json"), "utf8")) as Meta;
  const ageH = (Date.now() - new Date(meta.updatedAt).getTime()) / 3_600_000;
  const results = await Promise.all([
    // The Gold and Diamond tools (lib/gold-file.ts, 2026-12-25): people pay for them, so files that stopped being written are red.
    check("Premium tool files", async () => {
      const { readGold } = await import("@/lib/gold-file");
      const f = readGold("US");
      if (!f) return { status: "fail", detail: "no US file: the Premium tool files step of the price job is failing" };
      const days = (Date.now() - Date.parse(f.through)) / 86_400_000;
      return { status: days > 4 ? "fail" : days > 2.5 ? "warn" : "ok", detail: `${f.rows.length} US rows, ${f.through}` };
    }),
    check("Live site", async () => {
      if (!live) return { status: "warn", detail: "SITE_URL repository variable not set — live checks skipped" };
      const r = await fetch(site, { signal: AbortSignal.timeout(20000) });
      return r.ok ? { status: "ok", detail: `${r.status}` } : { status: "fail", detail: `HTTP ${r.status}` };
    }),
    // How old the prices on the LIVE site are (owner, 2026-11-23 UX review, P0 2: "every page said checked 30 hours ago").
    // The import and the release both run daily (owner, 2026-11-24), so live prices are under a day old
    // and every page says how old (CheckedAgo, amber past 12 hours). Red when a daily release was missed: over 36 hours.
    check("Live prices age", async () => {
      if (!live) return { status: "warn", detail: "SITE_URL repository variable not set — live checks skipped" };
      const r = await fetch(`${site}/prices.json`, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) return { status: "warn", detail: `prices.json HTTP ${r.status}` };
      const at = Date.parse(((await r.json()) as { generatedAt?: string }).generatedAt ?? "");
      if (!Number.isFinite(at)) return { status: "warn", detail: "prices.json has no generatedAt" };
      const h = (Date.now() - at) / 3_600_000;
      return h <= 36 ? { status: "ok", detail: `live prices ${h.toFixed(0)}h old (daily release)` } : { status: "fail", detail: `live prices are ${h.toFixed(0)}h old — a daily release was missed` };
    }),
    check("A card page", async () => {
      if (!live) return { status: "warn", detail: "SITE_URL repository variable not set — live checks skipped" };
      const r = await fetch(`${site}/cards`, { signal: AbortSignal.timeout(20000) });
      return r.ok ? { status: "ok", detail: `${r.status}` } : { status: "fail", detail: `HTTP ${r.status}` };
    }),
    // Best Basket's borrowed store shipping (scripts/borrow-shipping.ts, 2026-11-25): stale or thin means baskets leave stores out.
    check("Best Basket shipping", async () => {
      try {
        const f = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/shipping/borrowed.json"), "utf8")) as { generatedAt: string; stores: Record<string, unknown> };
        const age = (Date.now() - new Date(f.generatedAt).getTime()) / 3_600_000;
        const n = Object.keys(f.stores).length;
        if (age > 24 * 9) return { status: "fail", detail: `borrowed.json is ${(age / 24).toFixed(0)} days old — check the Refresh prices workflow's "Borrow measured shipping" step` };
        return { status: age > 72 || n < SITE.stores.length / 2 ? "warn" : "ok", detail: `${n} of ${SITE.stores.length} stores measured, ${age.toFixed(0)}h old` };
      } catch {
        return { status: "warn", detail: "data/shipping/borrowed.json missing — Best Basket has no store shipping" };
      }
    }),
    check("Daily price import", async () =>
      ageH < 30 ? { status: "ok", detail: `${ageH.toFixed(1)}h old` } : { status: ageH < 54 ? "warn" : "fail", detail: `data is ${ageH.toFixed(0)}h old — check the Refresh prices workflow` },
    ),
    check("Store imports", async () => {
      const bad = Object.entries(meta.stores).filter(([, s]) => !s.ok || s.matched === 0);
      return bad.length ? { status: bad.length > SITE.stores.length / 3 ? "fail" : "warn", detail: bad.map(([k, s]) => `${k}: ${s.error ?? "0 matched"}`).join("; ") } : { status: "ok", detail: `${SITE.stores.length} stores` };
    }),
    check("eBay budget", async () => {
      if (!process.env.EBAY_CLIENT_ID) return { status: "warn", detail: "EBAY_CLIENT_ID not set in GitHub secrets — no eBay prices" };
      if (!meta.ebay) return { status: "warn", detail: "no eBay run recorded yet" };
      const age = (Date.now() - new Date(meta.ebay.at).getTime()) / 3_600_000;
      if (age > 30) return { status: "warn", detail: `last eBay run ${age.toFixed(0)}h ago` };
      return { status: "ok", detail: `${meta.ebay.calls}/${meta.ebay.budget} calls on ${meta.ebay.day}, ${meta.ebay.eligible} eligible` };
    }),
    // Bing (and Copilot, Yahoo and DuckDuckGo, which read its index) hears of changed pages after each release (scripts/indexnow-submit.ts).
    // Amber, never red: a wait that never sees the release live, or a key IndexNow refuses, only slows those engines down.
    check("Bing ping", async () => {
      let at = "";
      try {
        at = (JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/state/indexnow.json"), "utf8")) as { at: string }).at;
      } catch {}
      const h = (Date.now() - Date.parse(at)) / 3_600_000;
      return h < 72 ? { status: "ok", detail: `last accepted ${h.toFixed(1)}h ago` } : { status: "warn", detail: `no ping accepted ${at ? `since ${at}` : "yet"}: check the IndexNow steps of the Refresh prices workflow` };
    }),
    // The Compare Empire network feed (scripts/family-sync.ts): sisters' "Also in this cluster"
    // blocks read it from GitHub, so a stale one silently empties their tiles for this site.
    check("Family feed", async () => {
      try {
        const f = JSON.parse(fs.readFileSync(path.join(FAMILY_DIR, FEED_FILE), "utf8")) as { generatedAt: string; items: unknown[] };
        const age = (Date.now() - new Date(f.generatedAt).getTime()) / 3_600_000;
        const sisters = familyFeeds().map((x) => x.site);
        if (age > 54) return { status: "fail", detail: `family-feed.json is ${age.toFixed(0)}h old — check the Refresh prices workflow's family step` };
        return { status: age > 30 ? "warn" : "ok", detail: `${f.items.length} items, ${age.toFixed(1)}h old; ${sisters.length} sister feeds (${sisters.join(", ") || "none yet"})` };
      } catch {
        return { status: "fail", detail: "data/public/family/family-feed.json missing — check the Refresh prices workflow's family step" };
      }
    }),
    // Amazon's Creators API (scripts/amazon-asins.ts, daily): informational until Amazon grants access ("off" without
    // secrets, "refused" until the store's account qualifies), then a warning if a market's finder stops running.
    check("Amazon ASIN finder", async () => {
      const dir = path.join(process.cwd(), "data/amazon");
      const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^status-[A-Z]+\.json$/.test(f)) : [];
      if (!files.length) return { status: "ok", detail: "not run yet (no AMAZON_CREATORS_* secrets, or no sealed products)" };
      const parts: string[] = [];
      let stale = 0;
      for (const f of files) {
        const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { at: string; state: string; known?: number; found?: number };
        const age = (Date.now() - new Date(s.at).getTime()) / 3_600_000;
        if (s.state === "ok" && age > 54) stale++;
        parts.push(`${f.slice(7, -5)}: ${s.state}${s.known != null ? `, ${s.known} ASINs` : ""}, ${age.toFixed(0)}h ago`);
      }
      return { status: stale ? "warn" : "ok", detail: parts.join("; ") };
    }),
    // Fetch TCG's row on card pages (DECISIONS.md 2026-11-11): four common cards' pages, read for Fetch's own link.
    // A warning at most: the page works without the row, and the row needs a release after FETCH_TCG_API_KEY is set.
    check("Fetch TCG row", async () => {
      if (!live) return { status: "warn", detail: "SITE_URL repository variable not set — live checks skipped" };
      const cat = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/public/catalog.json"), "utf8")) as { sets: { id: number; name: string }[]; products: { slug: string; kind: string; rarity: string | null; setId: number }[] };
      // The probe cards: the site's own probe set when it names one (SITE.fetchTcg.probeSet), else the Common cards.
      const probe = SITE.fetchTcg?.probeSet ? new RegExp(SITE.fetchTcg.probeSet) : null;
      const probeSets = new Set(cat.sets.filter((x) => (probe ? probe.test(x.name) : false)).map((x) => x.id));
      const slugs = cat.products.filter((x) => x.kind === "card" && (probe ? probeSets.has(x.setId) : x.rarity === "Common")).slice(0, probe ? 6 : 4).map((x) => x.slug);
      for (const slug of slugs) {
        const r = await fetch(`${site}/card/${slug}`, { signal: AbortSignal.timeout(20000) });
        if (r.ok && (await r.text()).includes("www.fetchtcg.com/cards")) return { status: "ok", detail: `the Fetch TCG row is on /card/${slug}` };
      }
      return { status: "warn", detail: `none of ${slugs.length} ${probe ? "probe" : "common"} cards shows a Fetch TCG row: FETCH_TCG_API_KEY missing in Vercel, the feed not read at the last build, or no stock at Fetch` };
    }),
    // The model-kit import (SITE.kits, scripts/import-kits.ts): its own file,
    // its own stores.
    ...(SITE.kits
      ? [
          check("Model kit import", async () => {
            const f = readKitFile();
            if (!f.generatedAt) return { status: "fail", detail: "data/public/kits.json missing — check the Refresh prices workflow's kit step" };
            const age = (Date.now() - new Date(f.generatedAt).getTime()) / 3_600_000;
            const bad = Object.entries(f.stores).filter(([, s]) => !s.ok || s.matched === 0);
            const total = SITE.kits!.stores.length;
            if (age > 54) return { status: "fail", detail: `kit data is ${age.toFixed(0)}h old` };
            if (f.kits.length < 100) return { status: "fail", detail: `only ${f.kits.length} kits` };
            if (bad.length) return { status: bad.length > total / 3 ? "fail" : "warn", detail: bad.map(([k, s]) => `${k}: ${s.error ?? "0 matched"}`).join("; ") };
            return { status: age > 30 ? "warn" : "ok", detail: `${f.kits.length} kits from ${total} stores, ${age.toFixed(1)}h old` };
          }),
        ]
      : []),
  ]);
  for (const r of results) console.log(`${r.status.toUpperCase().padEnd(4)} ${r.name}: ${r.detail}`);
  // Empire HQ's copy (status and our own sentences only: the branch is public, like this log).
  const overall = results.some((r) => r.status === "fail") ? "fail" : results.some((r) => r.status === "warn") ? "warn" : "ok";
  const status = { v: 1, site: SITE_HOST, at: new Date().toISOString(), overall, checks: results };
  fs.writeFileSync(process.env.OPS_STATUS_FILE || "ops-status.json", JSON.stringify(status, null, 1) + "\n");
  const bad = results.filter((r) => r.status === "fail");
  if (bad.length) {
    // A failed run makes GitHub email the repo owner (no email service needed). Warnings
    // wait for Empire HQ and the Monday report.
    console.error(`
${bad.length} check(s) failed: ${bad.map((r) => r.name).join(", ")}`);
    process.exit(1);
  }
}
main();
