import type { Post } from "./types";

// Trend guide batch, 7 Dec 2026: the Attack of the Vine! booster box is the second most-clicked product this week
// (data/demand.json). The set's chase-card post covers the singles; this one answers what to buy sealed and where.
// Prices are live tokens (lib/post-render.ts). The release dates are Ravensburger's, as reported by Star City Games (15 April 2026).
export const post: Post = {
  slug: "attack-of-the-vine-booster-box-price",
  title: "Attack of the Vine! booster box price: where it is cheapest today",
  description: "What the Lorcana Attack of the Vine! booster box, Illumineer's Trove, starter set and packs cost today at the cheapest store, and which one to buy.",
  date: "2026-12-07",
  keywords: ["attack of the vine booster box price", "attack of the vine booster box", "lorcana attack of the vine price", "attack of the vine illumineers trove", "lorcana set 13 booster box", "where to buy attack of the vine"],
  html: `
<p>Attack of the Vine!, Lorcana's Set 13, has been out since July 2026 and its booster box is still one of the most compared products on this site. On TCGplayer's market price today the box is <b>{{price:690384}}</b>, the Illumineer's Trove <b>{{price:690388}}</b> and a single pack <b>{{price:690386}}</b>. Below: the cheapest store for each and which one to buy.</p>

<h2>Attack of the Vine! sealed prices today</h2>
<p>TCGplayer's market price (recent US sales) and the cheapest in-stock store listing we found for each product, rebuilt from every day's prices. Switch the market at the top of the page for stores in your own country and currency.</p>
{{sealed:24666}}
<p>Open {{card:690384}} for every store, eBay and TCGplayer side by side, cheapest in stock first.</p>

<h2>Which Attack of the Vine! product to buy</h2>
<ul>
<li><b>The booster box ({{price:690384}})</b> is the cheapest way to open many packs. Work out its price per pack from the pack count on the store's listing and compare it with a loose pack ({{price:690386}}); the box should win clearly, or it is not a deal.</li>
<li><b>The Illumineer's Trove ({{price:690388}})</b> is the gift box: packs plus storage. Per pack it costs more than the booster box, so buy it for the box, not for the packs.</li>
<li><b>The Collection Starter Set, Rapunzel Edition ({{price:696136}})</b> is for someone starting a collection.</li>
<li><b>For specific cards,</b> buy singles. The set's dearest cards are in <a href="/blog/attack-of-the-vine-most-valuable-cards">Attack of the Vine! most valuable cards</a>, and <a href="/blog/lorcana-booster-box-or-singles">booster box or singles</a> shows how to check the numbers.</li>
</ul>

<h2>Is now a good time to buy?</h2>
<p>The set is five months old and two sets have followed it, so stores no longer price it alike. Compare the cheapest store in the table with the market price: a trusted store well under the market price is a fair buy. For scale, Hyperia City's box is {{price:706239}} today and the <a href="/blog/into-the-inkdark-pre-order-prices">Into the Inkdark pre-order</a> is {{price:723336}}.</p>

<h2>Before you buy</h2>
<ol>
<li><b>Count the shipping.</b> Our prices are item prices before shipping.</li>
<li><b>Check it is the English product</b> and that the listing is a full box, not a case or a single pack.</li>
<li><b>Buy sealed product from a store you trust.</b> Our <a href="/blog/how-to-spot-fake-lorcana-cards">guide to spotting fake Lorcana cards</a> covers what to check.</li>
</ol>
<p>Attack of the Vine! went on wide release on 24 July 2026 after prerelease from 17 July (Ravensburger's dates, as reported by Star City Games). Every card in it is on the <a href="/sets/attack-of-the-vine">set page</a>.</p>
`,
  faq: [
    { q: "How much is an Attack of the Vine! booster box?", a: "TCGplayer's market price today is {{price:690384}}. The table on this page shows the cheapest in-stock store price today, in your own currency." },
    { q: "When did Attack of the Vine! come out?", a: "Wide release was 24 July 2026, after prerelease from 17 July 2026." },
    { q: "How much is the Attack of the Vine! Illumineer's Trove?", a: "{{price:690388}} on TCGplayer's market price today." },
  ],
};
