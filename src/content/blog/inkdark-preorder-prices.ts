import type { Post } from "./types";

// Trend guide batch, 7 Dec 2026: the Into the Inkdark booster box is the most-clicked product on the site this week
// (data/demand.json). The October post explains the set; this one answers the buying question with today's pre-order prices.
// Prices are live tokens (lib/post-render.ts); the set facts are the ones already on the site (into-the-inkdark.ts).
export const post: Post = {
  slug: "into-the-inkdark-pre-order-prices",
  title: "Into the Inkdark pre-order prices: booster box, Collector display or Trove?",
  description: "What the Into the Inkdark booster box, Collector Booster display and Illumineer's Trove cost to pre-order today, the cheapest store for each, and which to pick.",
  date: "2026-12-07",
  keywords: ["into the inkdark booster box price", "into the inkdark pre order", "into the inkdark collector booster display price", "into the inkdark illumineers trove", "lorcana set 15 booster box", "lorcana collector booster price"],
  html: `
<p>Into the Inkdark is the Lorcana product our visitors compare most this week, two months before it ships. On TCGplayer's market price today the booster box is <b>{{price:723336}}</b>, the Collector Booster display <b>{{price:723333}}</b> and the Illumineer's Trove <b>{{price:723343}}</b>. Below: the cheapest store taking pre-orders for each, and how to choose between them.</p>

<h2>Into the Inkdark pre-order prices today</h2>
<p>TCGplayer's market price and the cheapest store listing we found for each product, rebuilt from every day's prices. Switch the market at the top of the page for stores in your own country and currency. Prerelease is 5 February 2027 and the general release is 12 February; a pre-order is a store's promise to ship on release.</p>
{{sealed:24890}}
<p>Open {{card:723336}} or {{card:723333}} for every store, cheapest first.</p>

<h2>Booster box, Collector display or Trove: which to pre-order</h2>
<ul>
<li><b>To play, draft or open a lot of packs:</b> the booster box ({{price:723336}}). It is the standard product and the one most stores list, so its price is the easiest to compare.</li>
<li><b>To chase the premium cards:</b> the Collector Booster display ({{price:723333}}). It is a 12-pack display in which every card is a premium foil, and it is the only place the serialized Illustrious cards are found. You are paying several times the booster box price for far fewer packs, so buy it for the chase, not for cards to play with.</li>
<li><b>As a gift or a first taste:</b> the Illumineer's Trove ({{price:723343}}), the smaller boxed product with packs and storage.</li>
<li><b>For specific cards:</b> wait for release and buy singles. No single has a price before the set is out.</li>
</ul>
<p>What Collector Boosters and the Illustrious rarity are is explained in <a href="/blog/into-the-inkdark-release-date-collector-boosters">Into the Inkdark: release date, Collector Boosters and Illustrious cards</a>.</p>

<h2>Pre-order now or wait?</h2>
<ul>
<li><b>Look at how far apart stores are.</b> The product page lists every store. If the cheapest is a store you trust and it sits well under the rest, a pre-order locks that in.</li>
<li><b>Treat the Collector display's market price with care.</b> It is a brand-new kind of product for Lorcana, and a market price before release rests on few sales.</li>
<li><b>Count the shipping,</b> and check the store's own ship date. Our prices are item prices before shipping.</li>
<li><b>Compare with a set that is out.</b> The <a href="/blog/attack-of-the-vine-booster-box-price">Attack of the Vine! booster box</a> is {{price:690384}} today and Hyperia City's is {{price:706239}}; a pre-order far above a box you can have this week is a premium for being first.</li>
</ul>
<p>Every store taking pre-orders is on the <a href="/preorders/into-the-inkdark">Into the Inkdark pre-order page</a>.</p>
`,
  faq: [
    { q: "How much is an Into the Inkdark booster box?", a: "TCGplayer's market price today is {{price:723336}}. The table on this page shows the cheapest store taking pre-orders, in your own currency." },
    { q: "How much is the Into the Inkdark Collector Booster display?", a: "{{price:723333}} on TCGplayer's market price today, for a 12-pack display." },
    { q: "When does Into the Inkdark come out?", a: "12 February 2027 everywhere, with prerelease on 5 February 2027, by the official Disney Lorcana product page." },
  ],
};
