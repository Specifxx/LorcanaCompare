import { SITE } from "@/site.config";

// The free tools, for the /tools hub and the homepage band. Sealed only (SITE.sealedOnly, 2026-12-18): the card tools
// (Rising Cards, Demand Finder, Best Basket, Trade Calculator) are retired and 301 to /tools (next.config.js).
const CARD_TOOLS = new Set(["/tools/rising", "/tools/demand", "/tools/best-basket", "/tools/trade"]);
const ALL_TOOLS = [
  { href: "/tools/is-this-a-good-price", name: "Is this a good price?", text: "Paste a store's product link and see how its price compares with every store we read, in seconds." },
  { href: "/daily", name: "Daily Price Duel", text: `Ten pairs of ${SITE.sealedOnly ? "booster boxes and decks" : "cards"} a day: pick the one worth more. Same puzzle for everyone; keep your streak and share your score.` },
  { href: "/tools/deal-finder", name: "Deal Finder", text: "Every in-stock card and box selling below TCGplayer market, in every market we track." },
  { href: "/tools/rising", name: "Rising Cards", text: "Cards climbing this week whose stock is thinning: the moves before they are obvious." },
  { href: "/tools/demand", name: "Demand Finder", text: "What players are buying out: cards most stores list but few still have in stock." },
  { href: "/tools/best-basket", name: "Best Basket", text: "Paste a deck or want list and get the cheapest price for every card, and which store can fill most of it." },
  { href: "/tools/trade", name: "Trade Calculator", text: "Value both sides of a trade at today's market price before you swap." },
  { href: "/tools/selling-fees", name: "Selling Fee Calculator", text: "What you actually keep after TCGplayer and eBay fees." },
];

export const TOOLS = SITE.sealedOnly ? ALL_TOOLS.filter((t) => !CARD_TOOLS.has(t.href)) : ALL_TOOLS;
