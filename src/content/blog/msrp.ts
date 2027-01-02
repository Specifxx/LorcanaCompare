import type { Post } from "./types";

// Buyer question: what should a Lorcana box cost? List prices are the US trade listings of a Lorcana distributor and ICv2; the Collector Booster price is as reported from Ravensburger.
// The list prices and their sources are src/content/msrp.ts; the tables and the counts are drawn from today's shop prices (lib/msrp-table.ts).
export const post: Post = {
  slug: "lorcana-msrp-booster-box-trove-pack-prices",
  title: "Disney Lorcana MSRP: what a booster box, Trove and pack should cost",
  description: "A Lorcana booster box has an MSRP of $143.76 and an Illumineer's Trove $49.99. Every recent set's list price beside what US stores charge today.",
  date: "2027-01-02",
  keywords: ["lorcana msrp", "lorcana booster box msrp", "illumineers trove msrp", "lorcana booster pack price", "lorcana collector booster msrp", "into the inkdark msrp"],
  html: `
<p>A standard Disney Lorcana booster box of 24 packs has a US list price (MSRP) of <b>$143.76</b>, which works out at <b>$5.99 a pack</b>. An Illumineer's Trove is <b>$49.99</b>. Those two figures have been the same for every set from Winterspell to Into the Inkdark. What changes is what stores charge: of the booster boxes below, {{msrpcount:boxes}}.</p>

<h2>Booster boxes: MSRP against today's price</h2>
<p>"In stock from" is the lowest price at a US store that has the box today, before shipping, with how far that is from MSRP. Newest set first.</p>
{{msrp:boxes}}
<p>The <b>Collector Booster display</b> is the odd one out. It arrives with Into the Inkdark, holds 12 packs instead of 24, and was reported at $35 a pack and $420 a display when Ravensburger announced it. Pre-orders have been listed far above that. If you want one near its list price, ask a local game store to put your name down before paying a marketplace price.</p>

<h2>Illumineer's Troves</h2>
<p>A Trove is $49.99 for eight booster packs, card dividers and a storage box. Eight loose packs at list price would be $47.92, so at MSRP the extras cost you about two dollars. At $80 or more you are paying for the box, and a booster box gives you more packs for the money. <a href="/blog/lorcana-illumineers-trove-vs-booster-box">Trove or booster box?</a> does that sum for each set.</p>
{{msrp:troves}}

<h2>Prerelease boxes and Collector packs</h2>
<p>Prerelease boxes have a list price of $39.99. They are made for store events, so few stores sell them on their own and the price swings more than a booster box's.</p>
{{msrp:other}}

<h2>How to use a list price</h2>
<ul>
<li><b>Newest set, at or under MSRP:</b> a fair price. Stores compete hardest on the set that has just come out, so look at a few before you settle for list.</li>
<li><b>Newest set, over MSRP:</b> usually early demand. Unless you need it for release week, set a price alert on the product page and wait for the next delivery.</li>
<li><b>A set from last year, over MSRP:</b> normal. Once stores sell through, the list price stops mattering, and the box costs what the last few sellers ask. <a href="/blog/lorcana-booster-boxes-ranked-by-price">Every Lorcana booster box ranked by price</a> shows how far that can go.</li>
<li><b>Far under MSRP from a shop you have never heard of:</b> check the shop before the price.</li>
</ul>

<h2>Where these prices come from</h2>
<p>We found no public price list from Ravensburger. The US list prices here are the ones printed in trade listings for each set: <a href="https://www.phdgames.com/2026/11/16/disney-lorcana-into-the-inkdark-ravensburger/" rel="nofollow">Into the Inkdark</a>, <a href="https://www.phdgames.com/2026/08/04/disney-lorcana-hyperia-city-ravensburger/" rel="nofollow">Hyperia City</a>, <a href="https://icv2.com/articles/news/view/62352/disney-lorcana-attack-vine-product-line-deets-revealed" rel="nofollow">Attack of the Vine!</a>, <a href="https://www.phdgames.com/2026/02/25/disney-lorcana-wilds-unknown-ravensburger" rel="nofollow">Wilds Unknown</a> and <a href="https://www.phdgames.com/2025/11/21/disney-lorcana-winterspell-ravensburger/" rel="nofollow">Winterspell</a>. The Collector Booster figures are <a href="https://resellcalendar.com/news/news/lorcana-into-the-inkdark-price-msrp-release-date-reseller/" rel="nofollow">as reported from Ravensburger's announcement</a>. They are US dollars and leave out sales tax; we have found no published list price for other countries, so we give none.</p>
`,
  faq: [
    { q: "What is the MSRP of a Disney Lorcana booster box?", a: "$143.76 in the US for a standard box of 24 packs, for every set from Winterspell to Into the Inkdark. That is $5.99 a pack." },
    { q: "How much is an Illumineer's Trove at MSRP?", a: "$49.99 in the US. It holds eight booster packs, card dividers and a storage box." },
    { q: "What is the MSRP of a Lorcana Collector Booster?", a: "$35 a pack and $420 for a display of 12 packs, as reported from Ravensburger's announcement of Into the Inkdark." },
    { q: "Why do Lorcana boxes sell above MSRP?", a: "MSRP is a suggestion, not a limit. When a set is scarce, before release or after stores have sold through it, sellers ask for more." },
  ],
};
