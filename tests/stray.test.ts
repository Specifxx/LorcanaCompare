// Listings that carry a sealed product's name and are something else. Every title is a real shop's, read on 2026-12-22.
import test from "node:test";
import assert from "node:assert/strict";
import { cardNames, strayListing } from "../src/lib/import/stray";
import { displayUnits, pricedAsOneUnit } from "../src/lib/import/sanity";

const SETS = ["Starter Deck 04: SEED Strike", "Phantom Aria", "Dual Impact", "Attack of the Vine!"];
const CARDS = cardNames(
  [
    "Gundam", "Zowort (C+)", "Amuro Ray (C+)", "Gundam (LR+)", "Gundam Aerial (Permet Score Six)", "Aile Strike Gundam", "Abyss Gundam",
    "Shining Gundam", "Quess Paraya", "Wing Gundam", "Core Booster", "Gundam Kyrios (Tail Booster)", "Zaku III (Sleeves)", "Hy-Gogg",
    "Striker Pack", "Minerva (C+)", "Eternal", "Strike", "SEED Strike", "Mulan - Elite Archer", "Abu - Cheeky Phantasm", "Attack of the Vine!",
  ],
  "Gundam Card Game",
  SETS,
);
const why = (title: string, product: string, option = "") => strayListing(title, option, product, CARDS);
const ST01 = "Starter Deck 01: Heroic Beginnings";

test("a title that opens with a card's name is that card, not the deck it comes in", () => {
  for (const [title, product] of [
    ["Zowort (C+)-Starter Deck 01: Heroic Beginnings-C+-Holofoil", ST01],
    ["Amuro Ray-Starter Deck 01: Heroic Beginnings-Common-Normal", ST01],
    ["Amuro Ray (C+) - Starter Deck 01: Heroic Beginnings (ST01)", ST01],
    ["Gundam Aerial (Permet Score Six) - Starter Deck 01: Heroic Beginnings (ST01)", ST01],
    ["Aile Strike Gundam - Starter Deck 04: SEED Strike (ST04) NM *FOIL*", "Starter Deck 04: SEED Strike"],
    ["2026 Gundam Card Game—Abyss Gundam #10 Starter Deck 11: Aquatic Assault—C+ Foil", "Starter Deck 11: Aquatic Assault"],
    ["Gundam Shining Gundam - Starter Deck 12: Raging Onslaught ST12", "Starter Deck 12: Raging Onslaught"],
    ["Gundam Quess Paraya Store Tournament Winner Pack 06 - Promotional Cards GCG-PR", "Store Tournament Winner Pack 06"],
    ["Wing Gundam-Deck Build Box Freedom Ascension-Legend Rare-Normal", "Freedom Ascension Deck Build Box"],
    ["Core Booster (012) [Dual Impact]", "Dual Impact Booster Pack"],
    ["Gundam Kyrios (Tail Booster) (023) [Phantom Aria]", "Phantom Aria Booster Pack"],
    ["Zaku III (Sleeves) (Store Tournament Winner Pack 02) (048) [Gundam Promotional Cards]", "Store Tournament Winner Pack 02"],
    ["Hy-Gogg (Store Tournament Participation Pack 05) (024) [Gundam Promotional Cards]", "Store Tournament Participation Pack 05"],
    ["Striker Pack (012) [Starter Deck 04: SEED Strike]", "Starter Deck 04: SEED Strike"],
    ["Minerva (C+) - Starter Deck 09: Destiny Ignition Single Card", "Starter Deck 09: Destiny Ignition"],
  ])
    assert.match(why(title, product) ?? "", /^the card "/, title);
});

test("a card named like the game is told by its rarity or its finish", () => {
  assert.equal(why("Gundam (LR+) - Starter Deck 01: Heroic Beginnings (ST01) NM *FOIL*", ST01), 'the card "gundam lr+"');
  assert.equal(why("Gundam - Starter Deck 01: Heroic Beginnings (ST01) NM *FOIL*", ST01), "one card");
});

test("the rest of what a shop sells under a product's name", () => {
  for (const [what, title, product, option] of [
    ["without its promo or box", "Gundam Card Game - Starter Deck 14: Heavy Dominion **BRICK ONLY**", "Starter Deck 14: Heavy Dominion"],
    ["without its promo or box", "Gundam CG - Starter Deck 08: Flash of Radiance [ST08] (Brick only no promo)", "Starter Deck 08: Flash of Radiance"],
    ["without its promo or box", "Freedom Ascension Deck Build Box - ONLY BRICK", "Freedom Ascension Deck Build Box"],
    ["without its promo or box", "Lorcana TCG: Set 5 Shimmering Skies - Starter Deck: Amethyst / Ruby (OPEN NO BOX)", "Disney Lorcana: Shimmering Skies Starter Deck (Amethyst & Ruby)"],
    ["a box break", "*BREAK* Gundam TCG: Phantom Aria Booster Pack [GD04]", "Phantom Aria Booster Pack"],
    ["a box break", "BREAK004 - Hyperia City - Booster Box (anglais) ***6 SPOTS*** 2", "Disney Lorcana: Hyperia City Booster Box", "2"],
    ["a box break", "Disney Lorcana TCG: Hyperia City Booster Pack (Set 14) Opened Live", "Disney Lorcana: Hyperia City Booster Pack", "Opened Live"],
    ["not the product", "Gundam Card Game: Dual Impact Booster Pack Display [GD02] (Pre-Order/Deposit)", "Dual Impact Booster Pack"],
    ["not the product", "Gundam - Starter Deck 12: Raging Onslaught Price Guide (ST12)", "Starter Deck 12: Raging Onslaught"],
    ["not the product", "Hyperia City Pack Rush – Combiticket met €10 korting voor TCGPARADISE (ZATERDAG)", "Disney Lorcana: Hyperia City Booster Pack"],
    ["not posted", "*** In Store Only *** Gundam: Flash of Radiance Starter Deck (ST08) *** In Store Only *** Limits Apply.", "Starter Deck 08: Flash of Radiance"],
    ["not posted", "Disney Lorcana TCG: Hyperia City Booster Pack *Local Pick-Up Only*", "Disney Lorcana: Hyperia City Booster Pack"],
    ["not posted", "Lorcana Winterspell Collection Starter Set - Stitch Edition In-Store Pick Up", "Disney Lorcana: Winterspell Collection Starter Set - Stitch Edition", "In-Store Pick Up"],
    ["not posted", "[Nur Abholung möglich] Disney Lorcana: Shimmering Skies - Starter Deck Amethyst and Ruby (Englisch)", "Disney Lorcana: Shimmering Skies Starter Deck (Amethyst & Ruby)"],
    ["card sleeves", "Disney Lorcana TCG: Shimmering Skies Card Sleeves 65 Pack", "Disney Lorcana: Shimmering Skies Booster Pack"],
    ["card sleeves", "Disney Lorcana: Into the Inklands: Card Sleeve Pack - Duck", "Disney Lorcana: Into the Inklands Booster Pack"],
    ["card sleeves", "Lorcana Fabled Sleeve Pack - Goofy", "Disney Lorcana: Fabled Booster Pack"],
    ["one card", "The Reforged Crown (Oversized)  - Illumineers Quest Palace Heist", "Disney Lorcana: Illumineer's Quest: Palace Heist", "Near Mint"],
    ["one card", "(100) Lorcana Rise of the Floodborn Single: Pack Tactics  Rare", "Disney Lorcana: Rise of the Floodborn Booster Pack", "Near-Mint"],
    ["damaged", "Lorcana TCG: Into the Inklands: Starter Deck - Ruby & Sapphire (Ding & Dent)", "Disney Lorcana: Into the Inklands Starter Deck (Ruby & Sapphire)"],
    ["damaged", "Disney Lorcana - Archazia's Island - Illumineer's Trove B Grade", "Disney Lorcana: Archazia's Island Illumineer's Trove", "B Grade"],
    ["more than the product", "Disney Lorcana Fabled Booster Box + Acrylic Case", "Disney Lorcana: Fabled Booster Box Case"],
    ["a deck box", "Disney Lorcana TCG Archazia's Island Ursula Deck Box - 80 Sleeved Card Deck Case", "Disney Lorcana: Archazia's Island Booster Box Case"],
  ] as const)
    assert.equal(why(title, product, option), what, title);
});

test("one pack on the box's page is not the box", () => {
  const box = "Dual Impact Booster Box";
  assert.equal(why("Gundam CG - GD02 - Dual Impact Booster Box Paquet de 12 cartes", box, "Paquet de 12 cartes"), "one pack of it");
  assert.equal(why("Shimmering Skies Booster Box Individual Pack", "Disney Lorcana: Shimmering Skies Booster Box", "Individual Pack"), "one pack of it");
  assert.equal(why("Archazia's Island - Booster Box Booster pack", "Disney Lorcana: Archazia's Island Booster Box", "Booster pack"), "one pack of it");
  for (const option of ["Boîte de 24 paquets", "Boite de 24 paquets", "Booster Box (24 Packs)", "24 Packs", "Sealed Case (Four Booster Box)", "Online", "Near Mint"])
    assert.equal(why(`Gundam CG - GD02 - Dual Impact Booster Box ${option}`, box, option), null, option);
  assert.equal(why("Phantom Aria - Booster Pack", "Phantom Aria Booster Pack", "Booster Pack"), null);
});

test("one deck is not the display it is sold from", () => {
  const display = "Disney Lorcana: Whispers in the Well Starter Deck Display";
  for (const title of [
    "Disney Lorcana - Whispers in the Well Starter Deck: Judy Hopps & Robin Hood (inclusief booster)",
    "Disney Lorcana - Whispers in the Well Starter Deck (set van 2 inclusief 2 boosters)",
    "Whispers in the Well: 2 Starter Deck Set",
    "Lorcana TCG: Whispers in the Well Starter Deck 2-pack",
    "Whispers in the Well Starter Deck (both)",
  ])
    assert.equal(why(title, display), "one deck of the display", title);
  for (const title of ["Disney Lorcana - Set 10 - Whispers In The Well Starter Deck Ensemble de 8", "Lorcana Whispers in the Well Starter Deck Display", "Whispers in the Well Starter Decks - Box of 8"])
    assert.equal(why(title, display), null, title);
  assert.equal(why("Lorcana Into the Inkdark Collector Booster Box", "Disney Lorcana: Into the Inkdark Collector Booster Display"), null);
});

test("the product itself is kept, whatever a shop writes around it", () => {
  for (const [title, product, option] of [
    ["Starter Deck 04: SEED Strike-Starter Deck 04: SEED Strike--Normal", "Starter Deck 04: SEED Strike", "Unopened"],
    ["Starter Deck 09: Destiny Ignition [Starter Deck 09: Destiny Ignition]", "Starter Deck 09: Destiny Ignition", "Near Mint"],
    ["Phantom Aria Booster Pack [GD04] Near Mint", "Phantom Aria Booster Pack", "Near Mint"],
    ["GD ST10 G Generation Eternal Generation Pulse", "Starter Deck 10: Generation Pulse"],
    ["Gundam CG - EB01 - Generation Eternal Eternal Nexus Booster Box", "Eternal Nexus Booster Box"],
    ["WAVE 2 - Gundam Card Game: Dual Impact [GD02] Booster Box", "Dual Impact Booster Box"],
    ["GUNDAM TCG STARTER DECK (ST1-ST4) ST01 HEROIC BEGINNINGS", ST01],
    ["RELEASE 30th JAN 2026: Gundam TCG - Steel Requiem Booster Pack GD03", "Steel Requiem Booster Pack"],
    ["[PRE ORDER] GUNDAM Blazing Fist GD07 Booster Box (1 Per Person/Order)", "Blazing Fist Booster Box"],
    ["Gundam Card Game SEED Strike ST04 English Starter Deck – Kira & Athrun Theme", "Starter Deck 04: SEED Strike"],
    ["GUNDAM CG - ETERNAL NEXUS - SLEEVE BOOSTER PACK", "Eternal Nexus Booster Pack"],
    ["Sale: GD06 Stardust Trails Booster Pack", "Stardust Trails Booster Pack"],
    ["Hyperia City Booster Pack - Hyperia City", "Disney Lorcana: Hyperia City Booster Pack", "nonfoil"],
    ["Disney Lorcana: The First Chapter Booster Pack (cheaper in-store)", "Disney Lorcana: The First Chapter Booster Pack"],
    ["Disney Lorcana: Wilds Unknown Booster Box (Available In-Store. Shipped May 15th)", "Disney Lorcana: Wilds Unknown Booster Box"],
    ["Disney Lorcana TCG: Hyperia City Booster Box *Local Incentive*", "Disney Lorcana: Hyperia City Booster Box"],
    ["Phantom Aria Booster Box (factory sealed, never opened)", "Phantom Aria Booster Box"],
    ["Ravensburger Disney Lorcana TCG: Archazia's Island Single Booster Pack (12 Cards)", "Disney Lorcana: Archazia's Island Booster Pack"],
    ["Attack of the Vine! Illumineer's Quest - The Great Hunny Rescue", "Disney Lorcana: Illumineer's Quest: The Great Hunny Rescue"],
  ] as const)
    assert.equal(why(title, product, option), null, title);
});

test("a product whose own name says the word is never refused for it", () => {
  assert.equal(why("Disney Lorcana: Fabled Gift Box - Elsa (Does Not Contain Fabled Packs) LIMIT 1", "Disney Lorcana: Fabled Gift Box - Elsa"), null);
  assert.equal(why("Disney Lorcana: Hyperia City Gift Box - (Beast) Case", "Disney Lorcana: Hyperia City Booster Box Case"), "a gift box");
});

test("a display at the price of one deck is one deck", () => {
  const units = displayUnits([
    { id: 1, setId: 9, name: "Starter Deck 09: Destiny Ignition", kind: "sealed" },
    { id: 2, setId: 9, name: "Starter Deck 09: Destiny Ignition Display", kind: "sealed" },
    { id: 3, setId: 9, name: "Starter Deck 09: Destiny Ignition Display Case", kind: "sealed" },
    { id: 4, setId: 10, name: "Disney Lorcana: Whispers in the Well Starter Deck Display", kind: "sealed" },
    { id: 5, setId: 10, name: "Disney Lorcana: Whispers in the Well Starter Deck (Amber & Emerald)", kind: "sealed" },
    { id: 6, setId: 10, name: "Disney Lorcana: Whispers in the Well Starter Deck (Sapphire & Steel)", kind: "sealed" },
    { id: 7, setId: 11, name: "Dual Impact Booster Display", kind: "sealed" },
  ]);
  assert.deepEqual([...units], [[2, [1]], [4, [5, 6]]]);
  assert.equal(pricedAsOneUnit(4400, 22000, [3717]), true); // EUR 39.90 on the display, one deck is US$37.17
  assert.equal(pricedAsOneUnit(19900, 22000, [3717]), false);
  assert.equal(pricedAsOneUnit(3999, null, [3050]), true); // the display has no market price yet, its deck has
  assert.equal(pricedAsOneUnit(3999, 6000, [3050]), false); // a display of two
  assert.equal(pricedAsOneUnit(3999, 22000, [null]), false); // nothing to judge by
});
