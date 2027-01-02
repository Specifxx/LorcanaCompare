import type { Post } from "./types";

// Blog batch, 17 Dec 2026 (owner: "add a couple more guides and blog posts"): a buyer question our gift guide only
// touches, Illumineer's Trove or booster box, answered set by set with live tokens (lib/post-render.ts). A Trove holds
// eight booster packs plus dividers and a storage box (as our gift guide states); a booster box holds 24 packs of 12
// cards. The per-pack figures in the text are dated 17 Dec 2026 and computed from TCGplayer's market price that day.
export const post: Post = {
  slug: "lorcana-illumineers-trove-vs-booster-box",
  title: "Lorcana Illumineer's Trove vs booster box: which is better value?",
  description: "What an Illumineer's Trove holds, what it costs per pack against a booster box in every recent Lorcana set, and when the Trove is the better buy.",
  date: "2026-12-17",
  image: { src: "/blog/lorcana-illumineers-trove-vs-booster-box.jpg", alt: "Lorcana Illumineer's Trove vs booster box: price per pack for Hyperia City and Attack of the Vine! on 17 December 2026" },
  keywords: ["illumineers trove vs booster box", "is the illumineers trove worth it", "lorcana trove price", "what is in an illumineers trove", "hyperia city illumineers trove", "lorcana booster box vs trove"],
  html: `
<p>Every main Lorcana set comes as a <b>booster box</b> of 24 packs and an <b>Illumineer's Trove</b>: eight packs, card dividers and a sturdy storage box. The Trove is the one you see in gift guides; the box is the one players open. Which is better value depends on what you want from it. Here are both for the last four sets, with today's prices.</p>

<h2>Trove or box: price per pack today</h2>
<p>TCGplayer market prices (recent US sales), updated every morning. Divide a Trove by 8 and a box by 24 for the price per pack.</p>
<ul>
<li><b>Hyperia City:</b> Trove {{price:706243}}, booster box {{price:706239}}. On 17 December: about $7.69 a pack in the Trove, $5.26 in the box.</li>
<li><b>Attack of the Vine!:</b> Trove {{price:690388}}, booster box {{price:690384}}. On 17 December: about $11.18 a pack in the Trove, $7.79 in the box.</li>
<li><b>Wilds Unknown:</b> Trove {{price:678168}}, booster box {{price:678165}}.</li>
<li><b>Into the Inkdark</b> (pre-order, February 2027): Trove {{price:723343}}, booster box {{price:723336}}.</li>
</ul>
<p>In every set we checked, the box is the cheaper way to buy packs, by a few dollars a pack. The gap is the storage box and dividers, plus the fact that Troves sell in smaller numbers.</p>

<h2>Hyperia City: every sealed product</h2>
<p>The cheapest in-stock store listing for each product today. Switch the market at the top of the page for stores in your own country and currency.</p>
{{sealed:24740}}

<h2>What is in an Illumineer's Trove</h2>
<p>Eight booster packs of the set, card dividers and a storage box that holds a collection, decorated for the set. The packs are the same packs as in a booster box: there is no special card or promo pack in a Trove that you cannot open from the box. You are paying for the packaging and for buying eight packs rather than 24.</p>

<h2>When the Trove is the better buy</h2>
<ul>
<li><b>As a present.</b> It looks like a gift, it holds the cards afterwards, and it costs less than a box. Our <a href="/blog/lorcana-gift-guide">Lorcana gift guide</a> has other ideas by budget.</li>
<li><b>When you want about eight packs and somewhere to keep them.</b> Eight loose packs plus a storage box can cost about the same, so price both.</li>
<li><b>When the box is out of stock</b> or much dearer where you live, which happens with older sets.</li>
</ul>

<h2>When the booster box is the better buy</h2>
<ul>
<li><b>You want as many packs as possible.</b> Three Troves cost noticeably more than one box for the same 24 packs.</li>
<li><b>You are playing a sealed event or a draft with friends.</b> A box splits evenly between players.</li>
<li><b>You are chasing Enchanted cards.</b> More packs, more chances; but for one particular card, buying the single is almost always cheaper. <a href="/blog/lorcana-booster-box-or-singles">Booster box or singles</a> shows how to check.</li>
</ul>

<h2>Which box, then?</h2>
<p>If you have settled on a booster box, <a href="/blog/hyperia-city-vs-attack-of-the-vine-booster-box">Hyperia City vs Attack of the Vine!</a> compares the two on shelves now. Every Trove we price is on the <a href="/sealed/illumineers-trove">Illumineer's Trove price list</a>.</p>

<h2>Before you buy</h2>
<ol>
<li><b>Count the shipping.</b> Our prices are item prices before shipping, and a Trove's box is bulky.</li>
<li><b>Check the set name.</b> Every set has its own Trove, and older ones cost more as they sell out.</li>
<li><b>Buy sealed product from a store you trust.</b> See <a href="/blog/how-to-spot-fake-lorcana-cards">how to spot fake Lorcana cards</a>.</li>
</ol>
<p>List prices for every recent set are on <a href="/blog/lorcana-msrp-booster-box-trove-pack-prices">the Lorcana MSRP page</a>.</p>
`,
  faq: [
    { q: "What is in a Lorcana Illumineer's Trove?", a: "Eight booster packs of the set, card dividers and a storage box for a collection. The packs are the same packs found in a booster box." },
    { q: "Is an Illumineer's Trove worth it?", a: "As a gift or a way to store a collection, yes. For packs alone, a booster box is cheaper per pack: on 17 December 2026, about $7.69 a pack in the Hyperia City Trove against $5.26 in the box, on TCGplayer's market price." },
    { q: "How many packs are in an Illumineer's Trove?", a: "Eight. A booster box holds 24." },
  ],
};
