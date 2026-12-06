import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { navGroups, phoneNav } from "@/lib/nav";

// The left rail (components/SideNav.tsx, owner 2026-11-03) and the room the
// page keeps for it: the CSS variable and the layout's padding must agree, and
// every link the rail shows must be a page that exists.
test("no left rail (owner, 2026-12-06): the layout does not mount it and the page keeps no sidenav room", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  assert.match(css, /--sidenav-w: 0px/);
  assert.doesNotMatch(css, /--sidenav-w: 15rem/);
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  assert.doesNotMatch(layout, /<SideNav/);
  assert.doesNotMatch(layout, /lg:pl-\[var\(--sidenav-w\)\]/);
});

test("every rail link points at a page of the site, and prices come first", () => {
  const groups = navGroups();
  assert.equal(groups[0].title, "Prices");
  assert.equal(groups[groups.length - 1].title, "Guides & news");
  const hrefs = [...groups.flatMap((g) => g.links), ...phoneNav()].map((l) => l.href);
  for (const h of hrefs) {
    assert.match(h, /^\/[a-z0-9/-]+$/, h);
    const dir = `src/app${h}`;
    let ok = false;
    try {
      readFileSync(`${dir}/page.tsx`);
      ok = true;
    } catch {
      // A hub under a dynamic segment ("/games/<slug>") is pinned by its own test.
      ok = /^\/games\//.test(h);
    }
    assert.ok(ok, `${h} has no page`);
  }
  // The rail never repeats a link, and the phone row is a subset of the rail.
  const rail = groups.flatMap((g) => g.links).map((l) => l.href);
  assert.equal(new Set(rail).size, rail.length);
  // (/tools, the index the phone row links, is one page for the rail's whole "Free tools" group.)
  for (const l of phoneNav()) assert.ok(l.href === "/tools" || rail.includes(l.href), `${l.href} is in the phone row but not the rail`);
});

test("the homepage order: hero, most popular, sealed, deals, reviews, guides, FAQ, and nothing else (Most popular first, 2026-11-20)", () => {
  const src = readFileSync("src/app/page.tsx", "utf8");
  const order = ["<CreatorsBubble />", "title={`Most popular", "<SealedHero", "Today's top deals", "<SiteReviews />", 'title="Guides"', "Frequently asked questions"];
  let at = -1;
  for (const o of order) {
    const i = src.indexOf(o, at + 1);
    assert.ok(i > at, `${o} out of order`);
    at = i;
  }
  for (const gone of ["chase cards`", "TOOLS", "MoverList", "Set price guides", "CreatorsTeaser", "AdSlot"]) assert.doesNotMatch(src, new RegExp(gone), gone);
});
