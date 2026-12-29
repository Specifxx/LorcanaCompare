// "See what's moving before you buy" (owner, 2026-12-28): the home page's one section of moving prices.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { storeDealsIn, type StoreDeal } from "../src/lib/data";
import { readGold } from "../src/lib/gold-file";
import { boardAt, BOARDS_MIN, movingBoards, MOVING_MIN, MOVING_ROWS } from "../src/lib/home-moving";
import { MARKETS } from "../src/lib/site-types";

const read = (p: string) => readFileSync(p, "utf8");
const page = read("src/app/page.tsx");
const boards = read("src/components/home/MovingBoards.tsx");
const css = read("src/app/globals.css");
const block = css.slice(css.indexOf("/* moving:start"), css.indexOf("/* moving:end"));
const deal = (n: number) => ({ p: { slug: `box-${n}`, name: `Box ${n}`, sealedType: "Booster Box", image: null }, offer: { cents: 10000 }, saving: 10 + n }) as unknown as StoreDeal;
const deals = (n: number) => Array.from({ length: n }, (_, i) => deal(i + 1));

test("the site's own data fills it: real products, real words, in the owner's order", () => {
  const ids = ["movers", "vanishing-stock", "price-gaps", "savings", "price-drops"];
  for (const m of MARKETS) {
    const all = movingBoards(m, readGold(m), storeDealsIn(m, 12));
    assert.deepEqual(all.map((b) => b.id), ids.filter((id) => all.some((b) => b.id === id)), m);
    for (const b of all) {
      assert.ok(b.rows.length >= MOVING_MIN && b.rows.length <= MOVING_ROWS, `${m} ${b.id}`);
      assert.equal(b.free, ids.slice(0, 3).includes(b.id) ? 2 : null, "a Gold tool reads two rows without a plan; savings and drops are free");
      for (const row of b.rows) {
        assert.match(row.href, /^\/(card|kits)\/[a-z0-9-]+$/, "a real product page");
        assert.ok(row.price && row.badge && !/undefined|NaN/.test(row.price + row.badge), row.href);
      }
    }
  }
});

test("a board with too little in it is not drawn, and no product stands on both saving boards", () => {
  assert.deepEqual(movingBoards("US", null, deals(MOVING_MIN - 1)), []);
  assert.deepEqual(movingBoards("US", null, deals(6)).map((b) => [b.id, b.rows.length, b.rows[0].badge]), [["savings", MOVING_ROWS, "Save 11%"]]);
  const all = movingBoards("US", readGold("US"), storeDealsIn("US", 12));
  const of = (id: string) => all.find((b) => b.id === id)?.rows.map((r) => r.href) ?? [];
  assert.equal(of("savings").filter((h) => of("price-gaps").includes(h)).length, 0);
  assert.equal(BOARDS_MIN, 2);
  assert.match(read("src/components/home/HomeMoving.tsx"), /boards\.length >= BOARDS_MIN/);
});

test("the boards change calmly on one still stage: in place, one change at a time, none played on a fast flick (owner, 2026-12-29)", () => {
  const stage = read("src/components/home/use-moving-stage.ts");
  assert.deepEqual([-1, 0, 0.2, 0.5, 0.99, 3].map((p) => boardAt(p, 6)), [0, 0, 1, 3, 5, 5]);
  assert.match(boards, /useMovingStage\(count, /);
  assert.doesNotMatch(boards + stage, /setInterval|scrollIntoView|preventDefault\(\);\s*scroll/);
  assert.match(stage, /const GAP_MS = 900;/, "a board stays long enough to be seen");
  assert.match(stage, /set\(want\)/, "straight to the board the scroll rests on, never through the ones between");
  assert.match(stage, /prefers-reduced-motion: reduce/, "plain tabs, nothing pinned");
  assert.ok(block.length > 500);
  assert.match(block, /\.mv-pin\[data-pin="on"\] > \.mv-stage \{ position: sticky/);
  assert.match(block, /@media \(scripting: none\)/, "every board shows without scripts");
  assert.doesNotMatch(block, /position: fixed|infinite|@keyframes|animation|rotate/);
});

test("the tabs work by tap and by keyboard, and every row is a link in the server's HTML", () => {
  for (const re of [/role="tablist"/, /role="tab"/, /role="tabpanel"/, /aria-selected=/, /ArrowRight/, /ArrowLeft/, /"Home"/, /"End"/, /tabIndex=\{i === at \? 0 : -1\}/]) assert.match(boards, re);
  assert.match(boards, /href=\{row\.href\}/);
  assert.match(boards, /b\.rows\.map\(/);
});

test("the home page draws it once, under the ads and above the products, and what it replaced is gone", () => {
  assert.equal(page.split("<HomeMoving").length, 2);
  assert.ok(page.indexOf("<BrowseAds") < page.indexOf("<HomeMoving"));
  assert.doesNotMatch(page, /<(HomePeek|SealedHero|DealGrid)\b/);
  assert.match(page, /\/tools\/deal-finder/, "the deals are still one tap away");
  for (const f of ["plans/HomePeek.tsx", "plans/PremiumPeek.tsx"]) assert.ok(!existsSync(`src/components/${f}`), f);
});
