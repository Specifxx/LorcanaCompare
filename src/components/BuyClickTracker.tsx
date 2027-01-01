"use client";
// Vercel Web Analytics custom event for every outbound buy click. Every buy
// link on the site goes through /go?u=…&s=<retailer>&m=<market>&p=<product>&from=<page>,
// so one delegated listener covers the price rows, eBay Picks, deals, guides
// and pre-orders without touching each component. Event: "buy_click" with
// retailer, market, product, page, plus the destination host. It sits next to
// the server-side ClickEvent row /go writes (admin dashboard); the Vercel
// event is the one visible in Vercel → Analytics → Events.
import { useEffect } from "react";
import { track } from "@vercel/analytics";
import { bxClick } from "@/lib/bx";
import { buyContext, buyTier } from "@/lib/buy-tier";
import { SITE } from "@/site.config";
import { installPaidVisitTagger } from "@/lib/paid-visit";
import { cartArmNow } from "@/lib/cart-list";
import { dockArmNow } from "@/lib/dock-arm";
import { adLookNow } from "@/lib/ad-look";

const NAMES: Record<string, string> = {
  tcgplayer: "TCGplayer",
  ebay: "eBay",
  amazon: "Amazon",
  fetchtcg: "Fetch TCG",
  ...Object.fromEntries(SITE.stores.map((s) => [s.key, s.name])),
};

export function BuyClickTracker() {
  useEffect(() => {
    // A paid ad visit adds ad=<mark> to every /go link it opens (lib/paid-visit.ts).
    installPaidVisitTagger();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='/go?']") as HTMLAnchorElement | null;
      if (!a) return;
      try {
        const q = new URL(a.href, location.origin).searchParams;
        const source = q.get("s") ?? "unknown";
        let host = "";
        try {
          host = new URL(q.get("u") ?? "").hostname.replace(/^www\./, "");
        } catch {}
        track("buy_click", { dock_arm: dockArmNow(), ad_look: adLookNow(), cart_arm: cartArmNow(),
          retailer: NAMES[source] ?? source,
          retailer_key: source,
          market: q.get("m") ?? "US",
          product: q.get("p") ?? "",
          page: q.get("from") ?? location.pathname,
          host,
          link_type: q.get("c") === "1" ? "checkout" : "product",
          nudge_arm: (() => { try { return localStorage.getItem("rn-arm") ?? ""; } catch { return ""; } })(),
          leave_arm: (() => { try { return localStorage.getItem("ln-arm") ?? ""; } catch { return ""; } })(),
        });
        // Boxes and cases programme (lib/bx.ts, lib/sealed-rank.ts): the sealed tier and placement in their own event (buy_click keeps
        // its properties), and the holdout's stages; the tier from a data-tier wrapper, else from the product's words (lib/buy-tier.ts).
        const tier = a.closest<HTMLElement>("[data-tier]")?.dataset.tier ?? buyTier(buyContext(a, location.pathname));
        const placeEl = a.closest<HTMLElement>("[data-place], [data-ad]");
        const placement = placeEl?.dataset.place || placeEl?.dataset.ad || q.get("from") || "";
        if (tier) track("buy_tier", { k: tier, placement });
        bxClick((n, p) => track(n, p as Record<string, string | number | boolean | null>), { paid: /^(tcgplayer|ebay|amazon)/.test(source), sealed: !!tier, tier });
      } catch {}
    };
    // Capture phase + auxclick: middle-clicks and new-tab opens count too.
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);
  return null;
}
