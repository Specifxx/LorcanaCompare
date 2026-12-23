// The ONE game-specific configuration file. Lorcana Compare and Gundam Compare
// run the same engine (the Rift Compare playbook, rebuilt lean); everything
// that differs between them — names, colours, data sources, stores, copy —
// lives here or in src/content/. Keep engine code free of game names.
import type { SiteConfig } from "@/lib/site-types";
import { STORES } from "@/content/stores";

export const SITE: SiteConfig = {
  key: "lorcana",
  name: "Lorcana Compare",
  shortName: "LorcanaCompare",
  wordmark: ["LORCANA", "COMPARE"],
  game: "Disney Lorcana",
  gameShort: "Lorcana",
  guideExamples: ["Booster Box", "Booster Box Case", "Illumineer's Trove"],
  domain: "lorcanacompare.com",
  tagline: "Compare Disney Lorcana card prices across every store",
  description:
    "Free Disney Lorcana price comparison: live prices for every Lorcana booster box, case, Illumineer's Trove and starter deck across TCGplayer, eBay and local game stores in the US, UK, Canada, Australia and the EU.",
  keywords: [
    "lorcana prices",
    "lorcana card prices",
    "disney lorcana price guide",
    "lorcana price checker",
    "cheapest lorcana booster box",
    "lorcana enchanted prices",
  ],
  adminEmails: ["bill.jyang101@gmail.com"],
  supportEmail: "compareempire@gmail.com",
  ownerEmail: "bill.jyang101@gmail.com",
  impactSiteVerification: "dda031ee-47ba-46d5-b639-93aba9b39be3",

  // TCGCSV mirrors TCGplayer's catalogue and prices daily (tcgcsv.com).
  priceAlerts: true,
  storeSpotlight: true,
  // Lorcana Compare's own invite to the Discord hub (lands in #lorcana; owner, 2026-11-20: grow the Discord).
  discordInvite: "https://discord.gg/SRrMNdKbDp",
  instagram: "https://www.instagram.com/tcgprices.app/",
  // The phone bottom nav (components/BottomNav.tsx, DECISIONS.md 2026-11-18): "optin" = only a visitor who opens any page with ?bn=1
  // sees it; "on" = everyone on a phone; "off" is the rollback (it ignores ?bn=1 too).
  bottomNav: "on",
  // Amazon US tracking ID in the owner's US Associates account (verified live 2026-10-28).
  amazonUsTag: "lorcanacompare-20",
  amazonAuTag: "lorcanacompare-22",
  tcgcsvCategoryId: 71,
  tcgplayerSlug: "lorcana-tcg",
  // Booster boxes in one Booster Box Case (eBay titles and store listings, 2026-11-07): a listing stating another count is another product.
  caseUnits: 4,
  casePacks: 96,
  // eBay: Collectible Card Games → CCG Individual Cards / Sealed Boxes.
  ebay: {
    query: "lorcana",
    singlesCategoryId: "183454",
    sealedCategoryId: "183456",
    // Cards under $10 get no eBay call; every sealed product does (owner, 2026-10-25).
    minPriceUsd: 10,
    // One eBay app, three sites (4,500 of its 5,000 a day): Lorcana 1,150,
    // Gundam 1,150, YGO 2,200 (2026-10-28; 1,500 each from the owner's
    // 2026-10-26 split, but Gundam and Lorcana spent ~1,000 a day covering every
    // eligible product while YGO's 3,400 eligible products hit the cap). Never
    // raise one without lowering another by the same amount.
    dailyBudget: 1150,
    // Canada joins at the UK's size (owner's region split, 2026-11-10: 192 Canadian visitors and 206 buy clicks on
    // Canadian pages a month, no Canadian eBay search): 1,150 × 0.125 ≈ 143 each for the UK, Australia and Canada.
    // The US needs about 620 a day for every eligible product and keeps any slots the others leave.
    marketShares: { US: 0.625, UK: 0.125, AU: 0.125, CA: 0.125 },
    // Run hour (UTC) — YGO Compare (12) and Gundam Compare (18) run at other
    // hours on the same eBay app so no two sites race for the shared 5,000.
    runHourUtc: 6,
  },

  // The low-traction cull (owner, 2026-11-07): cards under $1 leave the catalogue (new sets and any
  // card page Search Console shows people finding stay); 2,500 of 3,600 cards, near-zero search demand.
  catalogMinCardCents: 100,

  // Sealed only (owner, 2026-12-18: "switch lorcana compare ... to the dex/mtg engine"): boxes, cases, troves and decks, like
  // DexCompare and MTG Compare. Card pages took 48 of 290 buy clicks in 28 days (2 in the last 7); their URLs 301 to the set.
  sealedOnly: true,

  // Card numbers look like "207/204" (TCGplayer "Number" extended field).
  numberStyle: "fraction",
  // Crawlable hubs by card attribute (/cards/<facet>/<slug>), 2026-11-01.
  cardHubs: [
    { facet: "ink", attr: "InkType", noun: ["ink colour", "ink colours"], split: ";", title: "{v} {game} cards", blurb: "Every Lorcana card is one of six inks: Amber, Amethyst, Emerald, Ruby, Sapphire and Steel. Dual-ink cards count in both." },
    { facet: "franchise", attr: "Property", noun: ["franchise", "franchises"], exclude: ["Standard Characters", "Lorcana"], minItems: 15, title: "{v} {game} cards", blurb: "The Disney and Pixar film or show each card comes from." },
    { facet: "classification", attr: "Classification", noun: ["classification", "classifications"], split: ";", minItems: 20, title: "{v} {game} cards", blurb: "Classifications are the words under a character's name, such as Hero, Villain, Princess or Floodborn." },
    { facet: "type", attr: "CardType", noun: ["card type", "card types"], title: "{game} {v} cards" },
  ],
  rarityOrder: ["Enchanted", "Iconic", "Epic", "Legendary", "Super Rare", "Rare", "Uncommon", "Common", "Promo"],
  featureMinCents: 5000,
  chaseRarities: ["Enchanted", "Iconic", "Epic"],

  theme: {
    brand: "#d9a441",
    brandLight: "#f0c46a",
    brandDark: "#a87717",
    accent: "#7c5cff",
    pageDark: "#090a0c", // design v2 (2026-11-27): neutral near-black
    inkDark: ["#090a0c", "#111215", "#181a1e", "#1f2126", "#2c2e35", "#3e4149"],
    wordmarkGradient: "linear-gradient(180deg, #f6dc9a 0%, #d9a441 55%, #b07d1f 100%)",
    displayFont: "Plus Jakarta Sans",
  },
  // The lively look (owner, 2026-11-26): enchanted ink on a storybook night. Gold is the shine, amethyst and sapphire the
  // other two lights; the tiles take the six inks in turn (amber, amethyst, emerald, ruby, sapphire, steel).
  look: {
    art: "orbit",
    lights: ["#f0c46a", "#8b5cf6", "#3b82f6"],
    hues: ["#f5b83d", "#b06ee8", "#34c77b", "#f0566a", "#4c9bff", "#a9b6c9"],
  },
  halloween: {
    headline: "Ursula's Night: the ink runs dark until 31 October",
    blurb: "Spooky season on the Great Illuminary — find the cheapest Villain cards before the clock strikes midnight.",
  },
  christmas: {
    headline: "A Christmas wish upon a star",
    blurb: "booster boxes and gift sets, cheapest store first",
    guideHref: "/blog/lorcana-gift-guide",
    guideMore: " · Disney Lorcana gifts at every budget, cheapest store first",
  },
  // Cardboard Hero (GoAffPro, approved "Compare Empire" 2026-11-13) and Cardboard Hero Fredericton (2026-11-24).
  directReferrals: [
    { name: "Cardboard Hero", domains: ["cardboardhero.com"], param: "ref", code: "apthvqnu" },
    // Cardboard Hero Fredericton: the same owner's second shop, separate stock (GoAffPro, approved "CompareEmpire" 2026-11-24).
    { name: "Cardboard Hero Fredericton", domains: ["cardboardherofredericton.com"], param: "ref", code: "COMPAREEMPIRE" },
  ],
  fetchTcg: { gameId: "lorc", foilFinish: "Cold Foil" },
  popupSite: "lor",

  stores: STORES,
  // The whole Compare Empire family, card games first (2026-10-27, DECISIONS.md
  // "Every site links the whole family"). `anchor` is the link text.
  sisterSites: [
    { name: "Rift Compare", url: "https://riftcompare.com", game: "Riftbound", anchor: "Riftbound card prices", search: "https://riftcompare.com/browse?q={q}" },
    { name: "OP Compare", url: "https://opcompare.app", game: "One Piece", anchor: "One Piece card prices", search: "https://opcompare.app/browse?q={q}" },
    { name: "DexCompare", url: "https://dexcompare.io", game: "Pokémon", anchor: "Pokémon sealed prices", search: "https://dexcompare.io/us/sealed?q={q}" },
    { name: "MTG Compare", url: "https://mtgcompare.app", game: "Magic", anchor: "Magic: The Gathering sealed prices", search: "https://mtgcompare.app/us/sealed?q={q}" },
    { name: "Gundam Compare", url: "https://gundamcompare.com", game: "Gundam", anchor: "Gundam Card Game prices", search: "https://gundamcompare.com/cards?q={q}" },
    { name: "YGO Compare", url: "https://ygocompare.com", game: "Yu-Gi-Oh!", anchor: "Yu-Gi-Oh! card prices", search: "https://ygocompare.com/cards?q={q}" },
    { name: "Cyberpunk Compare", url: "https://cyberpunkcompare.com", game: "Cyberpunk TCG", anchor: "Cyberpunk TCG prices", search: "https://cyberpunkcompare.com/cards?q={q}" },
    { name: "BandaiCompare", url: "https://bandaicompare.com", game: "Union Arena, Fusion World & Digimon", anchor: "Union Arena, Fusion World and Digimon prices", search: "https://bandaicompare.com/cards?q={q}" },
    { name: "WargameCompare", url: "https://wargamecompare.com", game: "Wargames", anchor: "Miniature wargame prices" },
  ],
  family: { id: "lorcana" },
  social: { reddit: "https://www.reddit.com/r/Lorcana/" },
};
