import type { Post } from "./types";
import { storyBars, storyFigures, storyShelf, storyTimeline } from "@/lib/story";

// New-year guide, 29 Dec 2026 (owner's ask). One question: which Lorcana booster box is cheapest at the end of 2026, and what does a cheap one leave
// out. Prices: TCGplayer market in this site's daily history (data/history), first and last reading 24 Oct to 28 Dec 2026, written as dated figures.
// Core legality: ROTATION_SET in src/content/sets.ts (Core allows Fabled and later since 17 July 2026). Inkdark: 12 Feb 2027 and prerelease 5 Feb from
// disneylorcana.com, US$143.76 for 24 packs from the distributor PHD Games (16 Nov 2026). Cosmic Quest: no day announced, so none is given.
export const post: Post = {
  slug: "lorcana-booster-boxes-ranked-by-price",
  title: "Every Lorcana booster box ranked by price at the end of 2026",
  description: "Into the Inklands and Azurite Sea are the cheapest Lorcana boxes at US$112, but neither is Core legal. All 14 boxes ranked, and how prices moved.",
  date: "2026-12-29",
  keywords: ["lorcana booster box prices", "cheapest lorcana booster box", "lorcana booster boxes ranked", "lorcana 2026 review", "lorcana core legal sets", "lorcana 2027 sets", "into the inkdark booster box price"],
  html: `
<p>The cheapest Lorcana booster boxes at the end of 2026 are <b>Into the Inklands</b> and <b>Azurite Sea</b>, both US$112 on TCGplayer's market. If you play Core Constructed, look at <b>Hyperia City</b> instead: at US$126 it is the cheapest box whose cards are all legal there. Of the 14 main-set boxes, 11 cost less now than in late October.</p>
${storyShelf([
  { src: 531521, alt: "Into the Inklands booster box", href: "/card/disney-lorcana-into-the-inklands-booster-box" },
  { src: 578093, alt: "Azurite Sea booster box", href: "/card/disney-lorcana-azurite-sea-booster-box" },
  { src: 706239, alt: "Hyperia City booster box", href: "/card/disney-lorcana-hyperia-city-booster-box" },
  { src: 678165, alt: "Wilds Unknown booster box", href: "/card/disney-lorcana-wilds-unknown-booster-box" },
  { src: 485256, alt: "The First Chapter booster box", href: "/card/disney-lorcana-the-first-chapter-booster-box" },
])}

<h2>All 14 booster boxes, cheapest first</h2>
<p>Each price is TCGplayer's market price, the average of recent sales there, on our last reading by 28 December 2026. The October column is 24 October, the first day this site recorded. "Core" says whether the whole set is legal in Core Constructed.</p>
<table>
<thead><tr><th>Box</th><th>Now</th><th>24 October</th><th>Core</th></tr></thead>
<tbody>
<tr><td><a href="/card/disney-lorcana-into-the-inklands-booster-box">Into the Inklands</a></td><td>$112</td><td>$125</td><td>No</td></tr>
<tr><td><a href="/card/disney-lorcana-azurite-sea-booster-box">Azurite Sea</a></td><td>$112</td><td>$121</td><td>No</td></tr>
<tr><td><a href="/card/disney-lorcana-ursulas-return-booster-box">Ursula's Return</a></td><td>$120</td><td>$127</td><td>No</td></tr>
<tr><td><a href="/card/disney-lorcana-hyperia-city-booster-box">Hyperia City</a></td><td>$126</td><td>$150</td><td>Yes</td></tr>
<tr><td><a href="/card/disney-lorcana-archazias-island-booster-box">Archazia's Island</a></td><td>$134</td><td>$147</td><td>No</td></tr>
<tr><td><a href="/card/disney-lorcana-shimmering-skies-booster-box">Shimmering Skies</a></td><td>$143</td><td>$144</td><td>No</td></tr>
<tr><td><a href="/card/disney-lorcana-reign-of-jafar-booster-box">Reign of Jafar</a></td><td>$153</td><td>$155</td><td>No</td></tr>
<tr><td><a href="/card/disney-lorcana-rise-of-the-floodborn-booster-box">Rise of the Floodborn</a></td><td>$174</td><td>$170</td><td>No</td></tr>
<tr><td><a href="/card/disney-lorcana-attack-of-the-vine-booster-box">Attack of the Vine!</a></td><td>$180</td><td>$178</td><td>Yes</td></tr>
<tr><td><a href="/card/disney-lorcana-wilds-unknown-booster-box">Wilds Unknown</a></td><td>$192</td><td>$227</td><td>Yes</td></tr>
<tr><td><a href="/card/disney-lorcana-winterspell-booster-box">Winterspell</a></td><td>$218</td><td>$251</td><td>Yes</td></tr>
<tr><td><a href="/card/disney-lorcana-whispers-in-the-well-booster-box">Whispers in the Well</a></td><td>$220</td><td>$216</td><td>Yes</td></tr>
<tr><td><a href="/card/disney-lorcana-the-first-chapter-booster-box">The First Chapter</a></td><td>$411</td><td>$471</td><td>No</td></tr>
<tr><td><a href="/card/disney-lorcana-fabled-booster-box">Fabled</a></td><td>$805</td><td>$827</td><td>Yes</td></tr>
</tbody>
</table>
<p>A shop can be cheaper than the market price. The <a href="/sealed/booster-box">booster box price list</a> has today's lowest price for each one.</p>

<h2>Why isn't the oldest box always the dearest?</h2>
<p>Lorcana doesn't get dearer in a straight line with age. The First Chapter, the first set, costs US$411. But the third, fourth and sixth sets are the three cheapest boxes on the list, below everything printed in the past year.</p>
<p>Part of the reason is the rotation. Since 17 July 2026, Core Constructed allows only Fabled and later sets. A card from an older set stays legal only if it was printed again in Fabled or later. So a box of Into the Inklands is a fine thing to open or draft at home, and a poor way to build a tournament deck. Every older set is still legal in Infinity Constructed, apart from cards on its ban list.</p>

<h2>Which box should you buy?</h2>
<h3>To play Core</h3>
<p>Hyperia City. It is US$54 less than the next cheapest Core-legal box, Attack of the Vine!, and it is the set most likely to be on the shelf at your local shop. We compare the two in <a href="/blog/hyperia-city-vs-attack-of-the-vine-booster-box">Hyperia City vs Attack of the Vine!</a></p>
<h3>To open with family or draft</h3>
<p>Into the Inklands or Azurite Sea. Both work out at about US$4.65 a pack for 24 packs. Rotation makes no difference at a kitchen table.</p>
<h3>To build one deck</h3>
<p>Probably no box at all. Buying the cards you need is usually cheaper, as we explain in <a href="/blog/lorcana-booster-box-or-singles">booster box or singles</a>.</p>

<h2>Which boxes fell most this autumn?</h2>
${storyBars("Four booster boxes, 28 December 2026. The pale end of each bar is the price on 24 October.", [
  { label: "Winterspell", value: 217.73, show: "$218", before: 251.24, beforeShow: "$251 in October, down 13%" },
  { label: "Wilds Unknown", value: 191.58, show: "$192", before: 226.86, beforeShow: "$227 in October, down 16%" },
  { label: "Hyperia City", value: 125.58, show: "$126", before: 150.45, beforeShow: "$150 in October, down 17%" },
  { label: "The First Chapter", value: 411.44, show: "$411", before: 471, beforeShow: "$471 in October, down 13%" },
])}
<p>Three boxes went up: Rise of the Floodborn, Whispers in the Well and Attack of the Vine!, none by more than US$5. Hyperia City's fall is the easiest to explain. Our October reading was one day after its general release, when a new box usually costs the most.</p>

<h2>What's coming to Lorcana in 2027?</h2>
${storyTimeline([
  { when: "5 February 2027", title: "Into the Inkdark prerelease", text: "Local shops open the villains' set a week early." },
  { when: "12 February 2027", title: `<a href="/sets/into-the-inkdark">Into the Inkdark</a>`, text: "The 15th set and the first with Collector Boosters.", photo: { src: 723336, alt: "Into the Inkdark booster box", href: "/card/disney-lorcana-into-the-inkdark-booster-box" } },
  { when: "2027, no day given", title: "Cosmic Quest", text: "Announced at D23. Ravensburger has not published a release day, so be wary of a shop that quotes one.", soon: true },
  { when: "No date", title: "A digital Lorcana", text: "A version for phones and computers is in development. No launch date has been given.", soon: true },
])}
<p>The Inkdark dates are from the <a href="https://www.disneylorcana.com/en-US/product/into-the-inkdark" rel="nofollow">official product page</a>.</p>

<h2>What should an Into the Inkdark box cost?</h2>
${storyFigures([
  { show: "$300", label: "first market price we saw, 24 October" },
  { show: "$181", label: "market price, 28 December" },
  { show: "$143.76", label: "list price for the same 24 packs" },
])}
<p>The pre-order price has come down 40% in two months and is still above the <a href="https://www.phdgames.com/2026/11/16/disney-lorcana-into-the-inkdark-ravensburger/" rel="nofollow">US$143.76 list price</a>. Hyperia City was US$150 the day after its release and US$125 two weeks later. If you don't need a box in release week, there is a good case for waiting. If you want one on the day, compare <a href="/blog/into-the-inkdark-pre-order-prices">Into the Inkdark pre-order prices</a> first.</p>

<h2>What we'd do</h2>
<ul>
<li><b>Playing Core this winter:</b> a Hyperia City box, and nothing older than Fabled unless you know which cards were printed again.</li>
<li><b>Opening packs for fun:</b> whichever of Into the Inklands and Azurite Sea has the lower price with delivery today.</li>
<li><b>Waiting for Inkdark:</b> use US$143.76 as the line. Above it you are paying extra to be early.</li>
</ul>
<p>Selling a few pulls to pay for the box? Check what you keep with the <a href="/tools/selling-fees">selling fee calculator</a> before you count on it.</p>
<p>To see whether a price is fair, set it beside the list price: <a href="/blog/lorcana-msrp-booster-box-trove-pack-prices">Lorcana MSRP for boxes, Troves and packs</a>.</p>
`,
  faq: [
    { q: "What is the cheapest Lorcana booster box?", a: "Into the Inklands and Azurite Sea, both about US$112 on TCGplayer's market on 28 December 2026. Neither set is legal in Core Constructed, except for cards printed again in Fabled or later." },
    { q: "What is the cheapest Core-legal Lorcana booster box?", a: "Hyperia City, at US$126 on 28 December 2026. Attack of the Vine! was next at US$180." },
    { q: "What is the most expensive Lorcana booster box?", a: "Of the 14 main-set boxes, Fabled, at US$805 on TCGplayer's market in late December 2026. The First Chapter was second at US$411." },
    { q: "When is the next Lorcana set?", a: "Into the Inkdark, on 12 February 2027, with prerelease events from 5 February." },
  ],
};
