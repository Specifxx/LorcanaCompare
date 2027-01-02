"use client";
// The price rows: every offer for the visitor's market, cheapest in-stock
// first, each with a tracked buy button. TCGplayer and eBay US stay listed in
// every market as the reference ("≈" converted at the day's ECB rate).
// Out-of-stock rows fold behind a button, as on RiftCompare: they are the
// last thing a buyer needs and used to push the live prices off the screen.
// Row order is lib/price-rows.ts, shared with the phone buy block.
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { AmazonPrice, AMAZON_PRICE_DISCLAIMER } from "./AmazonPrice";
import type { AmazonCell } from "@/lib/amazon-live";
import { SITE } from "@/site.config";
import { CURRENCY, MARKETS, MARKET_LABEL, type Market, type Offer } from "@/lib/site-types";
import { ago, money } from "@/lib/format";
import { Flag } from "./Flag";
import { FETCH_PINNED, ebaySearchUrl, goHref, subId, tagged } from "@/lib/affiliate";
import { DEAL_LABEL, buyButtonClass, checkButtonLabel, isPartnerRow } from "@/lib/buy-button";
import { CartAddButton } from "./cart/CartAddButton";
import { priceRows, totalCents, type ShipMode } from "@/lib/price-rows";
import { setShipMode, useShipMode } from "@/lib/ship-mode";
import { storeCounts } from "@/lib/stock-words";
import { cheapestDelivered, deliveryNote, type KitShippingData } from "@/lib/kit-shipping";
import type { FetchRows } from "@/lib/fetchtcg";
import { useMarket } from "./ClientPrefs";
import { ReportPrice } from "./ReportForms";
import { StoreVote } from "./StoreVote";
import { bestTreatment } from "@/lib/best-price";
import { BestPriceTag } from "./BestPriceTag";
import { TcgSaleChip } from "@/components/TcgSaleChip";
import { applyFilter, folds, openRange } from "@/lib/row-filter";
import { RowFold, RowTools, useAnchor, useRowFilter } from "./RowFilter";
import { StoreSpotlight } from "./advertise/StoreSpotlight";

const NAMES: Record<string, string> = {
  tcgplayer: "TCGplayer",
  ebay: "eBay",
  ...Object.fromEntries(SITE.stores.map((s) => [s.key, s.name])),
  ...Object.fromEntries((SITE.kits?.stores ?? []).map((s) => [s.key, s.name])),
};

const PAID = new Set(["ebay", "tcgplayer", "amazon"]);

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function sourceName(o: Offer) {
  if (o.source === "ebay") return o.market === "US" ? "eBay" : `eBay ${o.market}`;
  return NAMES[o.source] ?? o.source;
}

/**
 * The pinned rows' classes. Until 2026-11-12 each drew an outline (eBay green, Amazon amber, the cheapest sky blue; owner, 2026-11-06
 * and 11-07). The owner then found "all the colored rows" too much and left the design to us (DECISIONS.md, "A calmer price table"):
 * the rows are plain rows again, in the same order with the same tags and links. The keys stay as hooks and draw nothing; the cheapest
 * row is marked by its tint, its "Best price" badge and the table's one filled button.
 */
export const PIN_OUTLINE = {
  ebay: "",
  amazon: "",
  fetch: "",
  cheapest: "",
} as const;

/** Where the phone's sticky buy bar hides (components/CardBuy.tsx). */
export const PRICE_TABLE_ID = "price-comparison";

 /** "Last known price · checked 5 hours ago" (owner, 2026-12-02): a stale marketplace row keeps its last price with its last-checked time, never a bare "In stock" and never struck through. Relative in the browser, like StockAge, because the page around it is cached for hours. */
export function StaleAge({ at }: { at: string | null | undefined }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => setText(ago(at)), [at]);
  if (!at) return <span className="block text-xs text-muted">Last known price</span>;
  return (
    <span className="block text-xs text-muted" title={new Date(at).toUTCString()} suppressHydrationWarning>
      Last known price · checked {text ?? new Date(at).toISOString().slice(0, 10)}
    </span>
  );
}

 /** "In stock as of 5 hours ago" (BUG-08, 2026-12-02): relative in the browser, because the page around it is cached for hours. A pre-order is not in
 *  stock and says so. `tagged`: the row carries a Pre-order tag from sm up, so the word is only written on a phone, where the tag has no room. */
export function StockAge({ at, preorder, tagged }: { at: string | null | undefined; preorder?: boolean; tagged?: boolean }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => setText(ago(at)), [at]);
  if (!at) return null;
  const words = preorder ? "Pre-order · checked" : "In stock as of";
  return (
    <span className="block text-xs text-muted" title={new Date(at).toUTCString()} suppressHydrationWarning>
      {preorder && tagged ? <><span className="sm:hidden">{words}</span><span className="max-sm:hidden">Checked</span></> : words} {text ?? new Date(at).toISOString().slice(0, 10)}
    </span>
  );
}

export function PriceTable({ ebayQuery, tcgUrl, offers, fx, productId, page, compact = false, maxRows, amazon = null, tableId = PRICE_TABLE_ID, product, image = null, fetchTcg = null, cartTitle, delivery = null, checkedAt, shipTo }: { /** what to look for on eBay when this market has no eBay price: the row is then a tagged search, never a number */ ebayQuery?: string; /** the product's own TCGplayer page, for the row with no TCGplayer price (kits have none) */ tcgUrl?: string } & { /** where each market's measured shipping was quoted to (lib/store-shipping.ts) */ shipTo?: Partial<Record<Market, string[]>> } & { /** each kit shop's weekly delivery quote (lib/kit-shipping.ts): a note on its row and the "cheapest delivered" line; never the order or the best price */ delivery?: KitShippingData | null } & { /** Fetch TCG's own price of this card (Australia only, lib/fetchtcg.ts): a paid row pinned under eBay, TCGplayer and Amazon, with the Ad tag, never ranked */ fetchTcg?: FetchRows | null } & { /** the product's picture, for the cart list (components/cart) */ image?: string | null; offers: Offer[]; fx: Record<string, number>; productId: number; page: string; compact?: boolean; /** the quick view lists at most this many rows (owner, 2026-11-17: 10 stores), pinned paid rows first, then the cheapest; the full page lists all */ maxRows?: number; amazon?: Partial<Record<Market, string | AmazonCell>> | null; /** null in the quick view: the page's own table keeps the id the buy bar watches */ tableId?: string | null; /** the product's name: shows "Report a wrong price" under the table */ product?: string; /** the cart's line title where `product` is left out (the quick view) */ cartTitle?: string; /** when the prices were last checked (Meta.updatedAt): the fallback age for rows without their own checkedAt */ checkedAt?: string | null }) {
  const { market, setMarket } = useMarket();
  const [showOut, setShowOut] = useState(false);
  const { filter, setFilter, expanded, setExpanded } = useRowFilter();
  const anchor = useAnchor();
  // TCGplayer, eBay and Amazon lead the one table (owner, 2026-12-02), then the stores by delivered total; the cheapest row, whichever
  // it is, wears the Best price tag. All three rows are always drawn (owner, 2027-01-02: "EVEN IF THERE ISNT A PRICE"): with no price the
  // row is a tagged search and its button says "Check on …", never a number. Amazon shows only its API's price, is never ranked and
  // never the cheapest. Both marketplaces keep the store row's thumbs and cart button (lib/cart-list.ts: manual lines
  // on their tagged links).
  // "Price + shipping" (default) or "Item price" (Reddit feedback, 2026-12-21; lib/ship-mode.ts): the paid rows stay pinned on top in both.
  const mode = useShipMode();
  const { inStock, refs, outOfStock, stale, cheapest, bestNote, lowestItem, display, pinned } = priceRows(offers, market, mode);
  const measured = offers.some((o) => o.market === market && o.shippingMeasuredAt);
  // The price a row shows: what the visitor chose to compare by.
  const shownCents = (o: Offer) => (mode === "price" ? o.cents : totalCents(o));
  const rows = display;
  // A cheapest row that pays nothing gets a plain tag, not the loud highlight (lib/best-price.ts, owner 2026-11-18).
  const treatment = bestTreatment(cheapest, rows);
  const cur = CURRENCY[market];
  const conv = (o: Offer) => (o.currency === cur ? null : Math.round((shownCents(o) / (fx[o.currency] ?? 1)) * (fx[cur] ?? 1)));
  // DexCompare's conversion layout (its buy-click rate is the family's highest, ~44%): the market the prices are for is stated and
  // switchable right above the rows, the best price is the one loud button, every other row says "View deal".
  const { available: storesIn, preorders: storesPre } = storeCounts(inStock);
  const picker = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line bg-raised px-3 py-2 text-xs text-muted" data-market-bar>
      <span>
        Prices for <Flag code={market} /> <b className="text-ink">{MARKET_LABEL[market]}</b>
        {storesIn > 0 && <> · {storesIn} store{storesIn === 1 ? "" : "s"} in stock</>}
        {storesPre > 0 && <> · {storesPre} store{storesPre === 1 ? "" : "s"} taking pre-orders</>}
        {mode === "price" ? " · Sorted by item price" : measured ? " · Sorted by total where shipping is known" : " · Sorted by price, shipping at checkout"}
      </span>
      {measured && !compact && !maxRows && <ShipModeSwitch mode={mode} />}
      {!compact && <span className="no-scrollbar flex max-w-full gap-1 overflow-x-auto sm:flex-wrap" role="group" aria-label="Show prices for">
        {MARKETS.map((m) => (
          <button key={m} type="button" onClick={() => setMarket(m)} aria-pressed={m === market} className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-full border px-2 text-xs font-semibold transition-colors sm:min-h-10 sm:px-2.5 ${m === market ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink/30"}`}>
            <Flag code={m} />{m}
          </button>
        ))}
      </span>}
    </div>
  );
  // A string is the tagged search; a cell (lib/amazon-live.ts) is the item's own page, with this build's price while under 24 hours old.
  const amazonCell = amazon?.[market];
  const amazonUrl = typeof amazonCell === "string" ? amazonCell : amazonCell?.url;
  const amazonLive = typeof amazonCell === "object" ? amazonCell.live : undefined;
  const ebaySite = market === "UK" || market === "AU" || market === "CA" ? market : "US";
  // The rows that lead the table: the pinned ones and a marketplace's last known price (lib/price-rows.ts `lead`).
  const isLead = (o: Offer) => pinned.includes(o) || (!!o.stale && (o.source === "tcgplayer" || o.source === "ebay"));
  const checkRow = (source: "tcgplayer" | "ebay" | "amazon", name: string, url: string, at: string) => (
    <tr key={`check-${source}`} data-check-row={source} className="border-t border-line">
      <td className="px-2 py-2.5 min-[360px]:px-3">
        <span className="font-medium text-ink [overflow-wrap:anywhere]">{name}</span>
        <span className="ad-pill ml-2">Ad</span>
      </td>
      <td className="hidden px-3 py-2.5 text-xs text-muted sm:table-cell">See today&apos;s listings on {name}</td>
      <td className="px-3 py-2.5 text-right text-muted"><span aria-hidden="true">–</span><span className="sr-only">No price held</span></td>
      <td className="py-2.5 pl-1 pr-2 text-right min-[360px]:px-3">
        <a href={goHref({ url, source, market: source === "ebay" ? ebaySite : source === "tcgplayer" ? "US" : market }, productId, `${page}_${at}`)} rel="sponsored nofollow noopener" target="_blank" className={`${buyButtonClass(source)} min-h-11 text-center max-sm:max-w-[5.5rem] max-sm:leading-tight sm:whitespace-nowrap`}>
          {checkButtonLabel(source)} <span aria-hidden="true" className="hidden sm:inline">↗</span>
        </a>
      </td>
    </tr>
  );
  const tcgSearchRow = tcgUrl && !rows.some((o) => isLead(o) && o.source === "tcgplayer") ? checkRow("tcgplayer", "TCGplayer", tcgUrl, "pinned_search") : null;
  const ebaySearchRow = ebayQuery && !rows.some((o) => isLead(o) && o.source === "ebay") ? checkRow("ebay", ebaySite === "US" ? "eBay" : `eBay ${ebaySite}`, ebaySearchUrl(ebayQuery, ebaySite), "pinned_search") : null;
  const amazonSearchRow = amazonUrl && !amazonLive ? checkRow("amazon", "Amazon", amazonUrl, "pinned") : null;
  if (!rows.length)
    return (
      <div className="overflow-hidden rounded-xl border border-dashed border-line">
        {picker}
        {(tcgSearchRow || ebaySearchRow || amazonSearchRow) && <table className="w-full text-sm"><tbody>{tcgSearchRow}{ebaySearchRow}{amazonSearchRow}</tbody></table>}
        <p className="border-t border-line p-4 text-sm text-muted">No store listings in {MARKET_LABEL[market]} right now. Try another market above.</p>
        {product && <div className="px-4 pb-3"><ReportPrice product={product} region={market} buttonClassName="btn-ghost px-3 py-1.5" /></div>}
      </div>
    );
  const live = [...inStock, ...refs, ...stale];
  // Delivery (kit pages): each shop's own quote beside its price, and the one line that adds them up.
  const noteOf = (o: Offer) => (delivery && o.inStock && o.source !== "ebay" && o.source !== "tcgplayer" ? deliveryNote(delivery[o.source], o.cents, (c) => money(c, o.currency)) : null);
  const delivered = compact ? null : cheapestDelivered(offers, market, delivery);
  const quoteDay = delivered ? delivery?.[delivered.offer.source]?.at : null;
  // Out-of-stock rows show when asked, or when nothing is in stock at all.
  const unfold = showOut || live.length === 0;
  // Owner, 2027-01-02: TCGplayer first, then eBay, then Amazon (priced), all above the stores; the pinned rows keep that order.
  // Marketplaces first (owner, 2026-12-02: "eBay and TCGplayer should behave exactly like the other store prices … except they have an
  // extra best price tag, are always shown on top, and have coloured buttons"): TCGplayer, eBay, then Amazon, then the stores, in the one
  // table (lib/price-rows.ts `display` puts the pinned rows first). "Best price" sits on the cheapest row, whichever it is.
  // Long price lists (owner, 2026-12-09; lib/row-filter.ts): on the full page, a table with FOLD_FROM or more store rows shows the
  // pinned paid rows untouched, then the tools bar and the cheapest TOP_STORES stores, then "Show all N". The tools' In stock chip
  // replaces the out-of-stock fold there. The quick view (maxRows) and the compact lists keep their own caps.
  const isStore = (o: Offer) => !pinned.includes(o) && !PAID.has(o.source) && !o.stale;
  const storeRows = rows.filter(isStore);
  const tools = !compact && !maxRows && folds(storeRows.length);
  const filterable = storeRows.map((o) => ({ o, name: sourceName(o), host: hostOf(o.url), open: o.inStock, ship: o.shippingCents != null ? { max: o.shippingCents } : null, cents: o.cents, price: money(o.cents, o.currency), currency: o.currency }));
  const view = tools ? applyFilter(filterable, filter, expanded) : null;
  const keep = view ? new Set(view.shown.map((r) => r.o)) : null;
  const uncapped = keep ? rows.filter((o) => (isStore(o) ? keep.has(o) : live.includes(o))) : compact ? rows.slice(0, 6) : unfold ? rows : rows.filter((o) => live.includes(o));
  const shown = maxRows ? uncapped.slice(0, maxRows) : uncapped;
  const moreRows = maxRows ? uncapped.length - shown.length + (compact || unfold ? 0 : outOfStock.length) : 0;
  const folded = compact || maxRows || tools ? 0 : unfold ? 0 : outOfStock.length;
  // The tools bar sits under the last pinned row (and Amazon's, which follows it).
  const headCount = shown.reduce((n, o, i) => (i === n && !isStore(o) ? n + 1 : n), 0);
  const range = view ? openRange(inStock.filter((o) => o.source !== "ebay" && o.source !== "amazon" && o.cents > 0).map((o) => ({ open: true, cents: o.cents, price: money(o.cents, o.currency) }))) : null;
  const toolsRow = view ? (
    <tr key="row-tools">
      <td colSpan={4} className="p-0" ref={anchor}>
        <RowTools filter={filter} setFilter={setFilter} view={view} total={storeRows.length} preorder={false} range={range} />
      </td>
    </tr>
  ) : null;
  const amazonCart = amazonUrl && amazonLive?.cents ? { href: tagged(amazonUrl, subId(market, `${page}_cart`, productId)), productUrl: amazonUrl, storeName: "Amazon", title: product ?? "", priceCents: amazonLive.cents, currency: amazonLive.currency ?? cur, image } : null;
  const amazonRow = amazonUrl && amazonLive ? (
    <tr data-amazon-row className={`border-t border-line ${PIN_OUTLINE.amazon}`}>
      <td className="px-3 py-2.5">
        <span className="font-medium text-ink [overflow-wrap:anywhere]">Amazon</span>
        <StoreVote url={amazonUrl} name="Amazon" className="ml-2 text-muted" />
        {!compact && amazonCart && <span className="block sm:hidden"><CartAddButton {...amazonCart} inline className="text-xs" /></span>}
        <span className="ad-pill ml-2">Ad</span>
      </td>
      <td className="hidden px-3 py-2.5 text-xs text-muted sm:table-cell">New, in stock on Amazon</td>
      <td className="px-3 py-2.5 text-right font-semibold tabular-nums"><AmazonPrice {...amazonLive} /></td>
      <td className="px-3 py-2.5 text-right">
        <span className="inline-flex items-center justify-end gap-2">
          {!compact && amazonCart && <CartAddButton {...amazonCart} className="hidden text-muted sm:inline-flex" />}
          <a href={goHref({ url: amazonUrl, source: "amazon", market }, productId, `${page}_pinned`)} rel="sponsored nofollow noopener" target="_blank" className={`${buyButtonClass("amazon")} min-h-11 whitespace-nowrap`}>
            {DEAL_LABEL} <span aria-hidden="true">↗</span>
          </a>
        </span>
      </td>
    </tr>
  ) : amazonSearchRow;
  // Fetch TCG (Australia only), a paid row with the small Ad tag and our referral link, never "Best price": not pinned since 2027-01-02 (FETCH_PINNED false, owner: "It shouldn't be at the very top if it's not cheap").
  // It sorts by price among the stores.
  // Every click goes through /go (buy_click, source "fetchtcg"); the cart link is tagged too.
  const fetchNodes = market === "AU" && fetchTcg
    ? fetchTcg.rows.map((r) => {
        const cartHref = tagged(r.url, subId("AU", `${page}_cart`, productId));
        return { price: r.priceCents, node: (
        <tr key={`fetchtcg-${r.condition}`} data-fetch-row className="border-t border-line">
          <td className="px-3 py-2.5">
            <span className="font-medium text-ink [overflow-wrap:anywhere]">Fetch TCG</span>
            <span className="ad-pill ml-2">Ad</span>
            <span className={compact ? "block" : "block sm:hidden"}><CartAddButton href={cartHref} productUrl={r.url} storeName="Fetch TCG" title={product ?? cartTitle ?? "Item"} detail={r.condition} priceCents={r.priceCents} currency="AUD" image={image} inline className="text-xs" /></span>
          </td>
          <td className="hidden px-3 py-2.5 text-xs text-muted sm:table-cell">
            <span className="tag mr-1">{r.condition}</span>
            In stock · postage at checkout · price on {new Date(fetchTcg.at).toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "Australia/Sydney" })}
          </td>
          <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
            {money(r.priceCents, "AUD")}
            {cheapest && cheapest.currency === "AUD" && shownCents(cheapest) > 0 && r.priceCents > shownCents(cheapest) && (
              <span className="block text-xs font-normal text-muted">+{Math.round(((r.priceCents - shownCents(cheapest)) / shownCents(cheapest)) * 100)}% vs cheapest</span>
            )}
          </td>
          <td className="px-3 py-2.5 text-right">
            <span className="inline-flex items-center justify-end gap-2">
            {!compact && <CartAddButton href={cartHref} productUrl={r.url} storeName="Fetch TCG" title={product ?? cartTitle ?? "Item"} detail={r.condition} priceCents={r.priceCents} currency="AUD" image={image} className="hidden text-muted sm:inline-flex" />}
            <a href={goHref({ url: r.url, source: "fetchtcg", market: "AU" }, productId, FETCH_PINNED ? `${page}_pinned` : page)} rel="sponsored nofollow noopener" target="_blank" className={`${buyButtonClass("fetchtcg")} min-h-10 whitespace-nowrap`}>
              {DEAL_LABEL} <span aria-hidden="true">↗</span>
            </a>
            </span>
          </td>
        </tr>
        ) };
      })
    : [];
  // Unpinned (FETCH_PINNED false): each Fetch row goes before the first store row that costs more, else after the last row shown.
  const fetchBefore = new Map<number, ReactNode[]>();
  if (!FETCH_PINNED) {
    for (const f of fetchNodes) {
      let at = shown.findIndex((o) => !pinned.includes(o) && !PAID.has(o.source) && (o.currency !== "AUD" || !o.inStock || totalCents(o) > f.price));
      if (at < 0) at = shown.length;
      fetchBefore.set(at, [...(fetchBefore.get(at) ?? []), f.node]);
    }
  }
  const pinnedFetch = FETCH_PINNED ? fetchNodes.map((f) => f.node) : [];
  // Amazon is the row right under the last pinned row (TCGplayer, then eBay), first when there is none.
  const amazonAfter = shown.reduce((at, o, i) => (isLead(o) ? i : at), -1);
  // eBay's search row goes right under TCGplayer's own, or opens the table when that row is a search too.
  const tcgAt = shown.findIndex((o) => isLead(o) && o.source === "tcgplayer");
  // A store's paid Store spotlight (SITE.storeSpotlight): under the full product page's table, never in it, never in the quick view and
  // never under a compact table (the pre-order list draws one per product: one box per page, one click counter);
  // only for the visitor's market, where that store has this in stock. It never changes the rows' order.
  const spotlight =
    SITE.storeSpotlight && tableId !== null && !compact ? (
      <StoreSpotlight site={SITE.key} market={market} rows={offers.filter((o) => o.market === market && !PAID.has(o.source) && !o.stale).map((o) => ({ url: o.url, inStock: o.inStock }))} />
    ) : null;
  return (
    <>
    <div id={tableId ?? undefined} className="card overflow-hidden">
      {picker}
      <table className="w-full text-sm">
        <thead className="bg-raised text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-3 py-2">Store</th>
            <th className="hidden px-3 py-2 sm:table-cell">Details</th>
            <th className="px-3 py-2 text-right">Price</th>
            <th className="px-3 py-2"><span className="sr-only">Buy</span></th>
          </tr>
        </thead>
        <tbody>
          {tcgSearchRow}
          {tcgAt < 0 && ebaySearchRow}
          {amazonAfter < 0 && amazonRow}
          {amazonAfter < 0 && pinnedFetch}
          {shown.map((o, i) => {
            const c = conv(o);
            const best = o === cheapest;
            const loud = best && treatment.loud;
            return (
              <Fragment key={i}>
                {i === headCount && toolsRow}
                {fetchBefore.get(i)}
                <tr className={`border-t border-line ${loud && !pinned.includes(o) ? "bg-open-soft/40" : ""} ${o.inStock || o.stale ? "" : "opacity-60"} ${best && inStock.length > 1 ? PIN_OUTLINE.cheapest : o.source === "ebay" && pinned.includes(o) ? PIN_OUTLINE.ebay : ""}`}>
                  <td className="px-2 py-2.5 min-[360px]:px-3">
                    <span className="font-medium text-ink [overflow-wrap:anywhere]">{sourceName(o)}</span>
                    {o.source === "tcgplayer" ? <TcgSaleChip className="ml-2" /> : null}{" "}
                    {o.stale ? <StaleAge at={o.checkedAt ?? checkedAt} /> : o.inStock ? <StockAge at={o.checkedAt ?? checkedAt} preorder={o.preorder} tagged /> : <span className="block text-xs text-muted sm:hidden">Out of stock</span>}
                    <StoreVote url={o.url} name={sourceName(o)} className="ml-2 text-muted" />
                    {/* Phones: the cart list's add button as a line under the store, where the row has no width to spare. */}
                    {o.inStock && (
                      <span className={compact ? "block" : "block sm:hidden"}><CartAddButton href={tagged(o.url, subId(o.market, `${page}_cart`, productId), { checkout: true })} productUrl={o.url} storeName={sourceName(o)} title={product ?? cartTitle ?? o.title} detail={o.printing && o.printing !== "Normal" ? o.printing : null} priceCents={o.cents} currency={o.currency} image={image} inline className="text-xs" /></span>
                    )}
                    {o.source === "ebay" && <span className="ad-pill ml-2">Ad</span>}
                    {best && <BestPriceTag treatment={treatment} note={bestNote} />}
                    {o === lowestItem && <span className="block text-xs text-muted" data-lowest-item="">Lowest item price</span>}
                    {noteOf(o) && <span className="block text-xs font-normal text-muted" data-delivery-note>{noteOf(o)}</span>}
                  </td>
                  <td className="hidden px-3 py-2.5 text-xs text-muted sm:table-cell">
                    {o.printing && o.printing !== "Normal" && <span className="tag mr-1">{o.printing}</span>}
                    {o.preorder && <span className="tag mr-1 border-pre text-pre">Pre-order</span>}
                    {o.stale && <span className="tag mr-1">Stale price</span>}
                    {!o.inStock && !o.stale && <span className="tag mr-1">Out of stock</span>}
                    {o.source === "tcgplayer" && <span>Lowest listing</span>}
                    {o.shippingCents != null && <span title={o.shippingMeasuredAt ? `One item at this price, measured at the store's own checkout${shipTo?.[market]?.length ? ` to ${shipTo[market]!.join(", ")}` : ""} on ${o.shippingMeasuredAt}. Before tax; the store's checkout is final.` : undefined}>{shipWords(o)}</span>}
                    {/* the price column gives the total itself unless the visitor compares by item price */}
                    {mode === "price" && o.shippingCents != null && (o.shippingMaxCents ?? o.shippingCents) > 0 && <span className="ml-1 font-semibold text-ink">· {shipSpan(o) ? "from" : "≈"} {money(totalCents(o), o.currency)} total</span>}
                  </td>
                  <td className="px-2 py-2.5 text-right font-semibold tabular-nums sm:px-3">
                    {mode === "total" && shipSpan(o) && <span className="text-xs font-normal text-muted">from </span>}
                    {money(shownCents(o), o.currency)}
                    <span className="block text-xs font-normal text-muted">{shipLine(o, mode)}</span>
                    {c != null && <span className="block text-xs font-normal text-muted">{o.source === "tcgplayer" ? "" : "≈ "}{money(c, cur)}</span>}
                    {pinned.includes(o) && cheapest && o !== cheapest && o.currency === cheapest.currency && shownCents(cheapest) > 0 && shownCents(o) > shownCents(cheapest) && (
                      <span className="block text-xs font-normal text-muted">+{Math.round(((shownCents(o) - shownCents(cheapest)) / shownCents(cheapest)) * 100)}% vs cheapest</span>
                    )}
                  </td>
                  <td className="py-2.5 pl-1 pr-2 min-[360px]:px-3 text-right">
                    {/* The cart list (components/cart, owner 2026-11-06): an in-stock store row, beside its button. */}
                    <span className="inline-flex items-center justify-end gap-2">
                    {!compact && o.inStock && (
                      <CartAddButton href={tagged(o.url, subId(o.market, `${page}_cart`, productId), { checkout: true })} productUrl={o.url} storeName={sourceName(o)} title={product ?? cartTitle ?? o.title} detail={o.printing && o.printing !== "Normal" ? o.printing : null} priceCents={o.cents} currency={o.currency} image={image} className="hidden text-muted sm:inline-flex" />
                    )}
                    <a href={goHref(o, productId, pinned.includes(o) ? `${page}_pinned` : page)} rel="sponsored nofollow noopener" target="_blank" className={`min-h-11 text-center max-sm:leading-tight sm:whitespace-nowrap ${buyButtonClass(o.source)} ${o.stale && isPartnerRow(o.source) ? "max-sm:max-w-[5.5rem]" : "whitespace-nowrap"}`}>
                      {o.stale && isPartnerRow(o.source) ? checkButtonLabel(o.source) : DEAL_LABEL} <span aria-hidden="true" className="max-[359px]:hidden">↗</span>
                    </a>
                    </span>
                  </td>
                </tr>
                {i === tcgAt && ebaySearchRow}
                {i === amazonAfter && amazonRow}
                {i === amazonAfter && pinnedFetch}
              </Fragment>
            );
          })}
          {fetchBefore.get(shown.length)}
          {headCount >= shown.length && toolsRow}
        </tbody>
      </table>
      {delivered && (
        <p className="border-t border-line px-3 py-2.5 text-sm" data-cheapest-delivered>
          <b className="text-ink">Lowest delivered price to {delivered.to}: {money(delivered.total, delivered.offer.currency)}</b>{" "}
          <span className="text-muted">
            ({money(delivered.offer.cents, delivered.offer.currency)} {delivered.fee === 0 ? "with free delivery" : `+ ${money(delivered.fee, delivered.offer.currency)} delivery`}).
            Each shop&apos;s own checkout quote for one small kit{quoteDay ? `, asked ${new Date(`${quoteDay}T00:00:00Z`).toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "UTC" })}` : ""}; {delivered.quoted} of {delivered.of} shops quoted. A big box or another address can cost more.
          </span>
        </p>
      )}
      {view && <div className="border-t border-line"><RowFold view={view} filter={filter} setFilter={setFilter} expanded={expanded} setExpanded={setExpanded} preorder={false} anchor={anchor} /></div>}
      {amazonLive && <p className="border-t border-line px-3 py-2 text-[11px] text-muted">* Amazon price: {AMAZON_PRICE_DISCLAIMER}</p>}
      {moreRows > 0 && <p className="border-t border-line px-3 py-2 text-xs text-muted">{moreRows} more listing{moreRows === 1 ? "" : "s"} on the full page</p>}
      {folded > 0 && (
        <button type="button" onClick={() => setShowOut(true)} className="w-full border-t border-line px-3 py-2.5 text-left text-sm text-muted hover:bg-raised hover:text-ink">
          Show {folded} out-of-stock listing{folded === 1 ? "" : "s"} ↓
        </button>
      )}
      {product && !compact && (
        <div className="border-t border-line px-3 pb-3 text-muted">
          <ReportPrice product={product} region={market} buttonClassName="btn-ghost px-3 py-1.5" stores={rows.filter((o) => o.source !== "ebay" && o.source !== "tcgplayer").map((o) => ({ name: sourceName(o), price: money(o.cents, o.currency) }))} />
        </div>
      )}
    </div>
    {spotlight}
    </>
  );
}

/** The cheapest in-stock price for the visitor's market, for tiles. */
export function LocalPrice({ offers, fallbackUsd }: { offers: Offer[]; fallbackUsd: number | null }) {
  const { market } = useMarket();
  const o = offers.find((x) => x.market === market && x.inStock);
  if (o) return <span>{money(o.cents, o.currency)}</span>;
  return <span>{money(fallbackUsd, "USD")}</span>;
}

const shipSpan = (o: Offer) => o.shippingMaxCents != null && o.shippingMaxCents !== o.shippingCents;

/** "+$8.99 shipping", "+$7.31–$13.69 shipping", "Free–$5.99 shipping", "Free shipping": a measured range stays a range. */
function shipWords(o: Offer): string {
  const min = o.shippingCents ?? 0;
  const max = o.shippingMaxCents ?? min;
  if (max === 0) return "Free shipping";
  if (min === max) return `+${money(max, o.currency)} shipping`;
  return min === 0 ? `Free–${money(max, o.currency)} shipping` : `+${money(min, o.currency)}–${money(max, o.currency)} shipping`;
}

/** The small line under a row's price: what the figure above it holds. With the total above it names the item price; with the item price above it, only the shipping. */
function shipLine(o: Offer, mode: ShipMode): string {
  if (o.shippingCents == null) return "shipping unknown";
  const paid = (o.shippingMaxCents ?? o.shippingCents) > 0;
  if (mode === "price") return paid ? shipWords(o) : "free shipping";
  return `${money(o.cents, o.currency)} item${paid ? ` + ${shipWords(o).replace(/^\+/, "")}` : " · free shipping"}`;
}

/** "Price + shipping" / "Item price": how the stores under the pinned rows rank. */
function ShipModeSwitch({ mode }: { mode: ShipMode }) {
  const opt = (m: "price" | "total", label: string) => (
    <button
      type="button"
      aria-pressed={mode === m}
      onClick={() => {
        if (mode !== m) setShipMode(m);
      }}
      className={`inline-flex min-h-10 items-center rounded-full border px-2.5 text-xs font-semibold transition-colors ${mode === m ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink/30"}`}
    >
      {label}
    </button>
  );
  return (
    <span className="flex flex-wrap items-center gap-1" role="group" aria-label="Rank stores by">
      {opt("total", "Price + shipping")}
      {opt("price", "Item price")}
    </span>
  );
}
