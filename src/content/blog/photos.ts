// Guide thumbnails show real products and cards (owner, 2026-12-17: "thumbnails should feature actual products and characters"):
// up to three TCGplayer product photos per post, hotlinked (images are TCGplayer's own, never copied). Ids are TCGplayer product ids
// from the catalogue. A post with no entry keeps its drawn cover (public/blog).
export const BLOG_PHOTOS: Record<string, number[]> = {
  "attack-of-the-vine-booster-box-price": [690384, 690385, 690386],
  "lorcana-black-friday-2026": [706239, 723343, 722591],
  "lorcana-booster-box-or-singles": [706239, 722591, 722592],
  "how-much-are-my-lorcana-cards-worth": [647663, 672472, 651106],
  "how-to-spot-fake-lorcana-cards": [647663, 672472, 651106],
  "lorcana-cards-by-disney-movie": [647663, 672472, 651106],
  "lorcana-gift-guide": [723343, 717854, 706239],
  "hyperia-city-card-list-prices": [722591, 722592, 722586],
  "hyperia-city-vs-attack-of-the-vine-booster-box": [706239, 690384],
  "lorcana-iconic-era-where-set-value-went": [647663, 651106, 651107],
  "into-the-inkdark-pre-order-prices": [723333, 723336, 723343],
  "into-the-inkdark-release-date-collector-boosters": [723333, 723335, 723336],
  "most-expensive-lorcana-cards": [647663, 672472, 651106],
  "lorcana-illumineers-trove-vs-booster-box": [706243, 706239],
  "where-to-buy-lorcana-cards-cheapest": [706239, 706243, 647663],
};

export function blogPhotoUrls(slug: string): string[] {
  return (BLOG_PHOTOS[slug] ?? []).map((id) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg`);
}
