// Sourced facts about one sealed type, by its /sealed/<slug>. A price here is the publisher's own and names who said it.
export interface TypeNote { /** Publisher's list price, US cents. */ msrpCents: number; msrpSource: string; faq: { q: string; a: string }[] }

export const TYPE_NOTES: Record<string, TypeNote> = {
  // US$49.99 at launch (Ravensburger's price list, March 2023: bleedingcool.com), for Whispers in the Well (ICv2, November 2025),
  // on Ravensburger's own US shop for Winterspell, and for Hyperia City (ICv2, October 2026). Read 22 December 2026.
  "illumineers-trove": {
    msrpCents: 4999,
    msrpSource: "Ravensburger",
    faq: [
      { q: "What is the MSRP of a Lorcana Illumineer's Trove?", a: "US$49.99. That is Ravensburger's US list price for The First Chapter in 2023 and still for Hyperia City in October 2026. Stores set their own prices, so older Troves can sell for far more and slower sets for less." },
      { q: "What is in an Illumineer's Trove?", a: "Eight booster packs, a full-art storage box, six card dividers, six damage-counter dice and a lore counter in recent sets. The First Chapter's Trove also had two deck boxes and a player's guide." },
    ],
  },
};

/** A second sealed type with its own price column on /sets, beside the booster box. */
export const SETS_EXTRA_TYPE: { type: string; label: string } | null = { type: "Illumineer's Trove", label: "Illumineer's Trove" };
