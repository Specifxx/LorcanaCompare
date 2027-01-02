import type { Post } from "./types";
import { post as hyperiaVsVine } from "./hyperia-vs-vine-box";
import { post as troveVsBox } from "./trove-vs-box";
import { post as inkdark } from "./into-the-inkdark";
import { post as inkdarkCards } from "./into-the-inkdark-card-list";
import { post as whereToBuy } from "./where-to-buy";
import { post as boxOrSingles } from "./box-or-singles";
import { post as giftGuide } from "./gift-guide";
import { post as fakeCards } from "./fake-cards";
import { post as blackFriday } from "./black-friday";
import { post as inkdarkPrices } from "./inkdark-preorder-prices";
import { post as vineBox } from "./attack-of-the-vine-box-price";
import { post as ranked2026 } from "./boxes-ranked-2026";

// Sealed only (2026-12-18): the card-list posts (each set's most valuable cards, the most expensive cards, cards by movie, the
// rarities, card values, the Iconic era and the Hyperia City card list) are retired; their URLs 301 (next.config.js RETIRED).
import { post as msrpGuide } from "./msrp";
export const POSTS: Post[] = [msrpGuide, inkdarkCards, ranked2026, hyperiaVsVine, troveVsBox, inkdarkPrices, vineBox, blackFriday, fakeCards, giftGuide, inkdark, whereToBuy, boxOrSingles];
