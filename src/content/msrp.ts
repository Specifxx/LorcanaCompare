// Published US list prices (MSRP). RULE: a number goes in only when somebody published it for THAT product, with the page it came from.
// Never guessed, never converted. `worked` marks the one sum we do ourselves: the packs in a box times that pack's published price.
export interface ListPrice {
  /** TCGplayer product id. */
  id: number;
  group: string;
  cents: number;
  source: string;
  worked?: boolean;
}

const INKDARK = "https://www.phdgames.com/2026/11/16/disney-lorcana-into-the-inkdark-ravensburger/";
const HYPERIA = "https://www.phdgames.com/2026/08/04/disney-lorcana-hyperia-city-ravensburger/";
const VINE = "https://icv2.com/articles/news/view/62352/disney-lorcana-attack-vine-product-line-deets-revealed";
const WILDS = "https://www.phdgames.com/2026/02/25/disney-lorcana-wilds-unknown-ravensburger";
const WINTER = "https://www.phdgames.com/2025/11/21/disney-lorcana-winterspell-ravensburger/";
const COLLECTOR = "https://resellcalendar.com/news/news/lorcana-into-the-inkdark-price-msrp-release-date-reseller/";

export const MSRP: ListPrice[] = [
  { id: 723336, group: "boxes", cents: 14376, source: INKDARK },
  { id: 706239, group: "boxes", cents: 14376, source: HYPERIA },
  { id: 690384, group: "boxes", cents: 14376, source: VINE },
  { id: 678165, group: "boxes", cents: 14376, source: WILDS },
  { id: 664819, group: "boxes", cents: 14376, source: WINTER },
  { id: 723333, group: "boxes", cents: 42000, source: COLLECTOR },
  { id: 723343, group: "troves", cents: 4999, source: INKDARK },
  { id: 706243, group: "troves", cents: 4999, source: HYPERIA },
  { id: 690388, group: "troves", cents: 4999, source: VINE },
  { id: 678168, group: "troves", cents: 4999, source: WILDS },
  { id: 664826, group: "troves", cents: 4999, source: WINTER },
  { id: 706245, group: "other", cents: 3999, source: HYPERIA },
  { id: 690389, group: "other", cents: 3999, source: VINE },
  { id: 682077, group: "other", cents: 3999, source: WILDS },
  { id: 723335, group: "other", cents: 3500, source: COLLECTOR },
];
