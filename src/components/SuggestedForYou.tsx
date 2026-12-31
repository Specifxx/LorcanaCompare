"use client";
// This site's tiles for "Suggested for you" (components/SuggestPanel.tsx; rules in lib/suggest-panel.ts, owner 2026-12-27 and 28: every
// visitor who isn't Premium, TCGplayer and eBay together). The sets this visitor opened first, never the product whose page this is.
// TCGplayer: the site's most popular sealed products at its market price, always in US$. eBay: the import's own listings for the visitor's
// eBay with their prices; with too few, tagged searches with no price of ours. All from /api/home-ads (CDN-held, no eBay call). Behind the
// traffic gate's pop-up switch, like every overlay ad here: nothing is drawn or fetched while it is off. from=tcg-suggest, ebay-suggest.
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { NoPopupsForPremium } from "@/components/premium/NoPopupsForPremium";
import { tcgAdPrice } from "@/lib/ad-price";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { casesFirst } from "@/lib/case-first";
import { money } from "@/lib/format";
import { ebayMarketOf, liveListings } from "@/lib/home-ad-pick";
import { loadHomeAds } from "@/lib/home-ads-load";
import { claimPrompt } from "@/lib/visitor-busy";
import { mixStores, suggestOrder, withoutThisPage } from "@/lib/suggest-panel";
import { POPUPS_ON } from "@/lib/traffic-gate";
import { SITE } from "@/site.config";
import { useMarket } from "./ClientPrefs";
import { SuggestPanel, useSuggest } from "./SuggestPanel";

function Suggested() {
  const path = usePathname() || "/";
  const { market } = useMarket();
  const s = useSuggest(path);
  if (!s) return null;
  return (
    <SuggestPanel
      key={path}
      site={SITE.key}
      path={path}
      view={s.view}
      claim={() => claimPrompt("suggest")}
      load={async () => {
        const d = await loadHomeAds();
        // Cases first, a box between each (owner, 2026-12-31; lib/case-first.ts), the sets this visitor opened leading both.
        const lead = <T extends { name: string; cents: number }>(o: { personal: boolean; items: T[] }) => ({ ...o, items: casesFirst(o.items, (t) => t.name, (t) => t.cents) });
        const sealed = lead(suggestOrder(withoutThisPage(d?.tcg ?? [], path), s.seen));
        const live = liveListings(d, market);
        const mine = lead(suggestOrder(withoutThisPage(live.tiles, path), s.seen));
        const on = ebayMarketOf(market);
        const tcg = sealed.items.map((t) => ({ key: t.slug, href: goHref({ url: t.url, source: "tcgplayer", market: "US" }, t.id, "tcg-suggest"), image: t.image, name: t.name, price: tcgAdPrice(t.cents, market) as string | null }));
        // eBay starts one further on, so the pair in view is never the same box twice.
        const ebay = mine.items.length
          ? [...mine.items.filter((t) => t.slug !== tcg[0]?.key), ...mine.items.filter((t) => t.slug === tcg[0]?.key)].map((t) => ({ key: t.slug, href: goHref({ url: t.url, source: "ebay", market: live.market }, t.id, "ebay-suggest"), image: t.image, name: t.name, price: (t.currency === "USD" ? tcgAdPrice(t.cents, market) : money(t.cents, t.currency)) as string | null }))
          : sealed.items.slice(1).map((t) => ({ key: t.slug, href: goHref({ url: ebaySearchUrl(`${SITE.gameShort} ${t.name}`, on), source: "ebay", market: on }, t.id, "ebay-suggest"), image: t.image, name: t.name, price: null }));
        return { personal: sealed.personal || mine.personal, items: mixStores(tcg, ebay) };
      }}
      onEvent={(k, v) => {
        try {
          track("suggest", { k, v });
        } catch {
          /* analytics never gets in the way */
        }
      }}
    />
  );
}

/** Never for Premium members (owner, 2026-12-13): see NoPopupsForPremium. */
export function SuggestedForYou() {
  if (!POPUPS_ON) return null;
  return (
    <NoPopupsForPremium>
      <Suggested />
    </NoPopupsForPremium>
  );
}
