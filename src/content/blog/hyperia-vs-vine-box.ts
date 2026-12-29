import type { Post } from "./types";

// Blog batch, 17 Dec 2026 (owner: "add a couple more guides and blog posts"): the two most-clicked Lorcana booster
// boxes this month side by side (data/demand.json: Attack of the Vine! first), in the "A vs B" shape that earns search
// traffic. Prices are live tokens (lib/post-render.ts). Set facts are the ones our set posts already source: Hyperia City
// (Set 14) prerelease 16 Oct, wide release 23 Oct 2026, 204 cards with 18 Enchanted, 18 Epic and 2 Iconic; Attack of
// the Vine! (Set 13) prerelease 17 July, wide release 24 July 2026 (Ravensburger's dates, as reported by Star City Games).
export const post: Post = {
  slug: "hyperia-city-vs-attack-of-the-vine-booster-box",
  title: "Hyperia City vs Attack of the Vine! booster box: which to buy",
  description: "Lorcana's two newest booster boxes compared: today's price, cost per pack, what each set is known for and which one suits you. Prices update daily.",
  date: "2026-12-17",
  image: { src: "/blog/hyperia-city-vs-attack-of-the-vine-booster-box.jpg", alt: "Hyperia City vs Attack of the Vine! booster box: TCGplayer market prices and cost per pack on 17 December 2026" },
  keywords: ["hyperia city vs attack of the vine", "hyperia city booster box price", "attack of the vine booster box price", "which lorcana booster box to buy", "best lorcana booster box", "lorcana set 14 vs set 13"],
  html: `
<p>Two Lorcana booster boxes are on most store shelves this December: <b>Hyperia City</b> (Set 14, out 23 October 2026) and <b>Attack of the Vine!</b> (Set 13, out 24 July 2026). Both hold 24 packs of 12 cards. On TCGplayer's market price today Hyperia City's box is <b>{{price:706239}}</b> and Attack of the Vine!'s <b>{{price:690384}}</b>. This guide compares the two on price, what is inside, and who each box is for.</p>

<h2>The two boxes, priced today</h2>
<p>TCGplayer's market price is recent US sales. The store tables below show the cheapest in-stock listing we found for each product today; switch the market at the top of the page for stores in your own country and currency.</p>
<ul>
<li><b>Hyperia City booster box:</b> {{price:706239}} on TCGplayer. A single pack is {{price:706241}}. Every store: {{card:706239}}.</li>
<li><b>Attack of the Vine! booster box:</b> {{price:690384}} on TCGplayer. A single pack is {{price:690386}}. Every store: {{card:690384}}.</li>
</ul>
<p>To compare them per pack, divide the box price by 24. On 17 December that came to about $5.26 a pack for Hyperia City and $7.79 for Attack of the Vine! on TCGplayer's market price, so the newer box was the cheaper one by a wide margin. The older set's box costs more as fewer stores still have it, which is normal for a set that has been out for five months.</p>

<h2>Hyperia City sealed prices</h2>
{{sealed:24740}}

<h2>Attack of the Vine! sealed prices</h2>
{{sealed:24666}}

<h2>What is in each set</h2>
<p><b>Hyperia City</b> brings Pixar's <i>Coco</i> into Lorcana and a new ink drops mechanic. It has 204 core cards, with 18 Enchanted, 18 Epic and 2 Iconic chase cards; the Iconics are Mickey and Cinderella. Every Hyperia City box, pack and trove is on <a href="/sets/hyperia-city">the set page</a>.</p>
<p><b>Attack of the Vine!</b> is the summer 2026 set. Its sealed products are on <a href="/sets/attack-of-the-vine">the set page</a>, and <a href="/blog/attack-of-the-vine-booster-box-price">where the box is cheapest</a> covers its other sealed products.</p>
<p>Both boxes pack the same way: 24 packs of 12 cards, with one foil in each pack. Neither guarantees a particular chase card, and we give no odds or forecasts here.</p>

<h2>Which one should you buy?</h2>
<ul>
<li><b>You want a box to open and play with:</b> Hyperia City. It is the newer set, it is what local events are playing now, and it is the cheaper box per pack today.</li>
<li><b>You are completing Attack of the Vine!:</b> buy it now rather than later. Boxes of older sets get scarcer as stores sell through, and the box is already dearer than Hyperia City's.</li>
<li><b>You want particular cards:</b> neither. Buying singles is almost always cheaper than opening for them; <a href="/blog/lorcana-booster-box-or-singles">booster box or singles</a> shows how to check.</li>
<li><b>You want something newer still:</b> <a href="/blog/into-the-inkdark-pre-order-prices">Into the Inkdark</a>, the next set, is on pre-order now for February 2027 at {{price:723336}} a box on TCGplayer.</li>
</ul>

<h2>Before you buy</h2>
<ol>
<li><b>Count the shipping.</b> Our prices are item prices before shipping, and on a box a store with free shipping can beat a cheaper one that charges for it.</li>
<li><b>Check it is the English booster box</b> and not a case, a Trove or a single pack.</li>
<li><b>Buy sealed product from a store you trust.</b> Our <a href="/blog/how-to-spot-fake-lorcana-cards">guide to spotting fake Lorcana cards</a> covers what to check.</li>
</ol>
<p>See where every other box sits in <a href="/blog/lorcana-booster-boxes-ranked-by-price">all 14 Lorcana booster boxes ranked by price</a>.</p>
`,
  faq: [
    { q: "Is Hyperia City or Attack of the Vine! cheaper?", a: "Hyperia City's booster box is {{price:706239}} on TCGplayer's market price today, against {{price:690384}} for Attack of the Vine!. On 17 December 2026 Hyperia City was the cheaper box by about $60." },
    { q: "How many packs are in a Lorcana booster box?", a: "24 booster packs of 12 cards, for both Hyperia City and Attack of the Vine!." },
    { q: "When did Hyperia City and Attack of the Vine! come out?", a: "Hyperia City on 23 October 2026, after prerelease from 16 October. Attack of the Vine! on 24 July 2026, after prerelease from 17 July." },
  ],
};
