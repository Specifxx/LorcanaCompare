import type { Post } from "./types";

// Into the Inkdark's cards while they are being shown (2026-12-30, owner: a card gallery of every reveal and leak for each game launching
// from 29 January, in Google). Official cards from Lorcana Player's list; leaked ones by name only, as TheGamer reported them, never
// their pictures. The gallery (lib/launches.ts) draws itself in once TCGplayer lists cards with pictures.
export const post: Post = {
  slug: "into-the-inkdark-card-list-leaks",
  gallery: "into-the-inkdark",
  title: "Into the Inkdark card list: every reveal and leak so far",
  description:
    "Lorcana Into the Inkdark card list so far: the cards officially shown, the seven leaked Enchanted cards and what is confirmed, before the 12 February 2027 release.",
  date: "2026-12-30",
  keywords: ["into the inkdark card list", "into the inkdark leaks", "lorcana set 15 card list", "into the inkdark enchanted cards", "lorcana leaks", "into the inkdark spoilers", "into the inkdark card gallery"],
  html: `
<p>Six <b>Into the Inkdark</b> cards have been officially shown so far, out of a main set of <b>204</b>. Another seven <b>Enchanted</b> cards have leaked and are not confirmed. The set releases everywhere on <b>12 February 2027</b>, after a prerelease on 5 February, so most reveals are still to come.</p>
<!--launch-gallery-->
<h2>Officially shown</h2>
<ul>
<li><b>The Evil Queen, Commanding Presence</b>: Illustrious</li>
<li><b>Maleficent, Biding Her Time</b>: Illustrious</li>
<li><b>Tinker Bell, Return of the Giant Fairy</b>: 195/204, Super Rare</li>
<li><b>The Dark Illuminary, Hades's Stronghold</b>: 169/204, Rare location</li>
<li><b>Ian Lightfoot, Normal-Sized Sorcerer</b>: 56/204, Rare</li>
<li><b>Feral Unicorns, Dangerous Pests</b>: 49/204, Common</li>
</ul>
<p>Names, numbers and rarities are from <a href="https://lorcanaplayer.com/into-the-inkdark-card-list-lorcana-set-15/" rel="nofollow">Lorcana Player's card list</a>, read on 29 December 2026. Illustrious cards come only in <a href="/blog/into-the-inkdark-release-date-collector-boosters">Collector Boosters</a>, with 23 numbered copies of each.</p>

<h2>Leaked, not confirmed: seven Enchanted cards</h2>
<p><a href="https://www.thegamer.com/disney-lorcana-into-the-inkdark-enchanted-leak/" rel="nofollow">TheGamer reported</a> on 18 December 2026 that seven Enchanted cards had appeared online. Ravensburger had not commented, so treat every name here as unconfirmed.</p>
<p><b>Posted on Instagram by a fan account:</b></p>
<ul>
<li>Moana, Versatile Voyager</li>
<li>Gaston, Ruthless Hunter</li>
<li>Queen of Hearts, Entitled Ruler</li>
<li>The Seven Dwarves, Found Family</li>
</ul>
<p><b>Posted on Reddit, and less certain:</b></p>
<ul>
<li>Hades, Dark Usurper</li>
<li>Snow White, Inkdark Adventurer</li>
<li>Stitch, Giant Troublemaker</li>
</ul>
<p>We list leaks by name only. We do not copy leaked pictures: a card's picture joins this page once it is officially out and TCGplayer lists it.</p>

<h2>What this tells us about the set</h2>
<p>Into the Inkdark is Lorcana's first villain-themed set, and the reveals fit: both Illustrious cards shown are villains. Six Illustrious cards are planned, so four are still to be shown. If the leaks are right, Enchanted cards also cover heroes such as Moana and Snow White.</p>
<p>To buy sealed, see <a href="/blog/into-the-inkdark-pre-order-prices">Into the Inkdark pre-order prices</a>: booster box, Collector display or Trove, and what each costs today.</p>
`,
  faq: [
    { q: "How many cards are in Into the Inkdark?", a: "The main set is numbered to 204. Epic, Enchanted, Iconic and Illustrious cards sit above that number." },
    { q: "Which Into the Inkdark cards have leaked?", a: "TheGamer reported seven Enchanted cards: Moana, Gaston, Queen of Hearts, The Seven Dwarves, Hades, Snow White and Stitch. None is confirmed by Ravensburger." },
    { q: "When does Into the Inkdark come out?", a: "Prerelease is 5 February 2027 and the full release is 12 February 2027." },
  ],
};
