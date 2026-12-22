// The Bing ping (scripts/indexnow-submit.ts, scripts/wait-release.sh; DECISIONS.md, 2026-12-22): every page once, again when it says
// something new, and never before the release is live.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { changed, fingerprint, MAX_URLS, pages, pick, productWords } from "../scripts/indexnow-submit";
import sitemap from "@/app/sitemap";
import { products } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

test("a page is news when it was never sent, moved 5% or more, or says something else", () => {
  assert.equal(changed(undefined, null), true, "never sent");
  assert.equal(changed(1000, 1049), false, "4.9%");
  assert.equal(changed(1000, 1050), true, "5%");
  assert.equal(changed(1000, 950), true, "5% down");
  assert.equal(changed(1000, null), false, "sold out: the page is still there, and is sent again when a new price comes");
  assert.equal(changed(null, 1000), true, "its first price");
  assert.equal(changed("a1", "a1"), false, "the same words");
  assert.equal(changed("a1", "b2"), true, "other words");
  assert.equal(changed(null, null), false, "nothing to compare: once");
});

test("a run is capped: lists, sets and guides first, then products, dearest first", () => {
  const c = Array.from({ length: MAX_URLS + 50 }, (_, i) => ({ url: `u/${i}`, is: i + 1 }));
  const got = pick([...c, { url: "u/set", is: "a1" }, { url: "u/about", is: null }], {});
  assert.equal(got.length, MAX_URLS);
  assert.deepEqual(got.slice(0, 2), ["u/set", `u/${MAX_URLS + 49}`]);
  assert.equal(pick([{ url: "u/a", is: 1000 }], { "u/a": 1000 }).length, 0);
});

test("the list is the sitemap, each page once: sets, releases, types and guides by their words, products by their price", async () => {
  const all = await pages();
  const is = new Map(all.map((p) => [p.url.slice(SITE_URL.length) || "/", p.is]));
  assert.equal(is.size, all.length, "no address twice");
  assert.deepEqual(all.map((p) => p.url), [...new Set((await sitemap()).map((e) => e.url))]);
  for (const gone of ["/cards", "/tools/rising"]) assert.ok(!is.has(gone), `${gone} is a search page or a redirect, sent every day until 2026-12-22`);
  for (const [p, v] of is) if (/^\/(sets|preorders|sealed)(\/|$)|^\/blog\//.test(p)) assert.equal(typeof v, "string", `${p} is compared by its words`);
  assert.ok([...is.keys()].some((p) => p.startsWith("/sets/")) && products().some((p) => typeof is.get(`/card/${p.slug}`) === "number"));
  assert.deepEqual(await pages(), all, "the same data says the same thing: nothing is sent twice for it");
});

test("a line that only grew a day older is the same line, and the product sentence has a fingerprint of its own", () => {
  assert.match(productWords(), /^[0-9a-f]{8}$/);
  assert.notEqual(fingerprint("Booster Box $149.97 at A"), fingerprint("Booster Box $149.97 at B"));
  const src = readFileSync("scripts/indexnow-submit.ts", "utf8");
  assert.match(src, /setAnswer\(\{ \.\.\.setAnswerInput\(s\), day: null \}, "US"\)/);
  assert.match(src, /typeAnswer\(h, typeRows\(h\.items, todayIso\(\)\), null\)/);
});

test("the ping waits for the release, and keeps its record", () => {
  const wf = readFileSync(".github/workflows/refresh-prices.yml", "utf8");
  const at = ["statuses: read", "name: Commit data", "run: bash scripts/publish-live-data.sh", "run: bash scripts/wait-release.sh", "steps.live.outcome == 'success'", "run: npx tsx scripts/indexnow-submit.ts", "name: Commit IndexNow state"].map((x) => wf.indexOf(x));
  assert.ok(at.every((x) => x > 0) && at.every((x, i) => !i || x > at[i - 1]), "commit, wait, ping only when live, keep the record");
  const step = wf.slice(wf.indexOf("name: Commit IndexNow state"));
  assert.ok(step.indexOf("[ -f data/state/indexnow.json ] || exit 0") > 0 && step.indexOf("[ -f data/state/indexnow.json ] || exit 0") < step.indexOf("git add data/state/indexnow.json"));
  assert.doesNotMatch(step, /\[deploy\]/, "the record never releases the site");
});
