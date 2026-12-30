import type { Launch } from "./launch-cards";

/** The sets with a card gallery now (scripts/launch-cards.ts reads their cards from TCGplayer's list every day). */
export interface SiteLaunch extends Launch {
  /** The set, as the gallery's heading and picture texts say it. */
  name: string;
  colourLabel: string;
  swatches?: Record<string, string>;
}

export const LAUNCHES: readonly SiteLaunch[] = [
  {
    slug: "into-the-inkdark",
    name: "Into the Inkdark",
    colourLabel: "Ink",
    swatches: { Amber: "#f2a900", Amethyst: "#8b4fb8", Emerald: "#2e9e4f", Ruby: "#d6283b", Sapphire: "#1e88c9", Steel: "#8a949c" },
    groups: [{ category: 71, group: 24890 }],
    fields: { colour: "InkType", type: ["CardType"], kind: "rarity", stats: [["Cost Ink", "Cost {}"], ["Strength", "Strength {}"], ["Willpower", "Willpower {}"], ["Lore Value", "Lore {}"]], text: ["Description"] },
    top: ["Iconic", "Enchanted", "Epic", "Legendary", "Super Rare", "Rare", "Uncommon"],
    until: "2027-03-12",
  },
];
