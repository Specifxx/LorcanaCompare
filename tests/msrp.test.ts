import test from "node:test";
import assert from "node:assert/strict";
import { MSRP } from "../src/content/msrp";
import { productById } from "../src/lib/data";
import { againstMsrp, msrpCount, msrpRows, msrpTable } from "../src/lib/msrp-table";
import { POSTS } from "../src/content/blog";
import { renderPost } from "../src/lib/post-render";

// The MSRP guide (2 Jan 2027): a list price is only ever one somebody published, for a product we have, with the page it came from.

test("every list price has a product, a source page and a sane amount", () => {
  assert.equal(new Set(MSRP.map((m) => m.id)).size, MSRP.length, "one list price per product");
  for (const m of MSRP) {
    assert.match(m.source, /^https:\/\//, `${m.id}: no source`);
    assert.ok(m.cents >= 100 && m.cents <= 100000, `${m.id}: ${m.cents} cents`);
  }
  const known = MSRP.filter((m) => productById(m.id));
  assert.ok(known.length >= MSRP.length / 2, "most of the listed products are in the catalogue");
});

test("the comparison rounds to whole percents and says which way", () => {
  assert.equal(againstMsrp(9000, 10000), "10% under");
  assert.equal(againstMsrp(12500, 10000), "25% over");
  assert.equal(againstMsrp(10020, 10000), "At MSRP");
});

test("the guide draws its tables, names no shop and leaves no token", () => {
  const post = POSTS.find((p) => p.html.includes("{{msrp:"));
  assert.ok(post, "no post carries an MSRP table");
  const html = renderPost(post.html);
  assert.doesNotMatch(html, /\{\{/, "a token was left in the page");
  for (const g of new Set(MSRP.map((m) => m.group))) {
    assert.ok(post.html.includes(`{{msrp:${g}}}`), `the guide does not show "${g}"`);
    assert.ok(msrpCount(g).length > 10);
    const rows = msrpRows(g);
    const table = msrpTable(g);
    for (const r of rows) {
      assert.ok(table.includes(`/card/${r.slug}"`), `${r.name} has no link`);
      assert.ok(r.low == null || (r.low > 0 && r.stores > 0));
    }
    if (rows.some((r) => r.worked)) assert.match(post.html, /\* Worked out by us/, `${g}: a worked-out price needs its note`);
  }
});

test("a group nobody lists draws nothing", () => {
  assert.equal(msrpTable("nothing"), "");
});
