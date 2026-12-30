import { KEEP_PAGE_SCRIPT } from "@/lib/keep-page";
import { SiteSponsorAds } from "@/components/advertise/SiteSponsorAds";
import { BX_BOOT_SCRIPT } from "@/lib/bx-boot";
import { BxTracker } from "@/components/BxTracker";
import { NavBoost } from "@/components/NavBoost";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";
import "@/components/plans/plans.css";
import "@/components/plans/member.css";
// The cart list's styles (components/cart): imported here, never from a component, so node tests can load them.
import "@/components/cart/cart.css";
import "@/components/cart/cart-drawer.css";
import "@/components/vault/vault.css";
import "@/components/site-reviews/site-reviews.css";
// The site's own look on top of the shared one (src/content/site.css; empty on a site that needs none).
import "@/content/site.css";
// The home page's ads (components/HomeAdsKit.tsx).
import "@/components/home-ads.css";
import "@/components/plans/day-bar.css";
import { SITE } from "@/site.config";
import { ensureLiveData } from "@/lib/live-data";
import { BottomNav } from "@/components/BottomNav";
import { SITE_URL } from "@/lib/site";
import { fitDescription } from "@/lib/seo-title";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { CHRISTMAS_FESTIVE_LAYER, SEASON_BOOT_SCRIPT } from "@/lib/season";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PreorderStrip } from "@/components/PreorderStrip";
import { HolidayStrip, holidayStripOn } from "@/components/HolidayStrip";
import { ImageRescue } from "@/components/ImageRescue";
import { PrefsProvider } from "@/components/ClientPrefs";
import { QuickView } from "@/components/QuickView";
import { RateCard } from "@/components/site-reviews/RateCard";
import { BuyClickTracker } from "@/components/BuyClickTracker";
import { ReturnNudge } from "@/components/ReturnNudge";
import { LeaveNudge } from "@/components/LeaveNudge";
import { ShareArrival } from "@/components/ShareArrival";
import { PhoneDockAds } from "@/components/PhoneDock";
import { GutterAds } from "@/components/GutterAds";
import { SiteTakeover } from "@/components/SiteTakeover";
import { SuggestedForYou } from "@/components/SuggestedForYou";
import { PhoneTopAd } from "@/components/PhoneTopAd";
import { ReturnBeacon } from "@/components/ReturnBeacon";
import { SinceLastVisit } from "@/components/SinceLastVisit";

const VA_QUEUE = "(function(){try{window.va=window.va||function(){(window.vaq=window.vaq||[]).push([].slice.call(arguments))};}catch(e){}})();";

// The engine's faces (Geist since design v2, 2026-11-27; Bricolage Grotesque and Inter before it), bundled as the latin
// subsets of the variable fonts (OFL, src/app/fonts): no font request at build or at runtime. Display is optional, not swap:
// both faces are preloaded, so a warm visit renders in them from the first paint, and a slow first visit keeps the size-adjusted
// fallback for that page instead of re-wrapping every line when the font lands (MTG Compare measured CLS 0.209 with swap).
// Empire design v2 "Ledger" (2026-11-27): Geist for words and headings, Geist Mono for figures (OFL, fonts/Geist-OFL.txt).
const display = localFont({
  src: [{ path: "./fonts/Geist-Variable.woff2", weight: "100 900" }],
  variable: "--font-display",
  display: "optional",
});
const sans = localFont({
  src: [{ path: "./fonts/Geist-Variable.woff2", weight: "100 900" }],
  variable: "--font-sans",
  display: "optional",
});
const mono = localFont({
  src: [{ path: "./fonts/GeistMono-Variable.woff2", weight: "100 900" }],
  variable: "--font-mono",
  display: "optional",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: fitDescription(SITE.description),
  keywords: SITE.keywords,
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.name, url: "/" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/", types: { "application/rss+xml": "/feed.xml" } },
  // Large image previews and full snippets in Google (Search, Discover, Images), as RiftCompare does.
  // A page that sets its own `robots` (noindex) replaces this whole object.
  robots: { googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};

// Dark by default (lib/theme.ts); the browser bar follows the default, not a saved light choice.
export const viewport: Viewport = { themeColor: "#070c1b", colorScheme: "dark light" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Newest published prices first (src/lib/live-data.ts): every page below renders after this await, so its readers see them.
  await ensureLiveData();
  return (
    // The boot scripts stamp data-theme and data-season on this element before React hydrates; React must not report that.
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`} data-festive={CHRISTMAS_FESTIVE_LAYER ? "on" : undefined} suppressHydrationWarning>
      <head>
        {/* A script file that fails to load never blanks the page (lib/keep-page.ts): first, so it hears every failure. */}
        <script dangerouslySetInnerHTML={{ __html: KEEP_PAGE_SCRIPT }} />
        {/* Boxes and cases programme holdout (lib/bx-boot.ts): 80% on, 20% hold, from 22 Dec; `bx-only` blocks hide for the hold. The
            Vercel queue first, so an event sent on mount is never dropped. */}
        <script dangerouslySetInnerHTML={{ __html: VA_QUEUE + BX_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT + SEASON_BOOT_SCRIPT }} />
        <link rel="preconnect" href="https://tcgplayer-cdn.tcgplayer.com" />
        {/* Impact's verifier reads the tag exactly as it issues it: `value`, not `content`. */}
        {SITE.impactSiteVerification && <meta name="impact-site-verification" {...{ value: SITE.impactSiteVerification }} />}
        {/* No AdSense (owner, 2026-11-18: AdSense is off). The loader cost phones ~180 KB of script and ~300 ms of blocking time even with no unit on the page. */}
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">
          Skip to content
        </a>
        {/* Clicks that feel instant on the real URLs: intent prefetch, the main tabs warmed when idle, a line on tap. */}
        <NavBoost warm={["/", "/sealed", "/cards", "/sets", "/tools/deal-finder"]} />
        <PrefsProvider>
          <Header />
          {/* One promo line at most (owner, 2026-11-23 UX review, P0 6): the sale line while it runs, else the pre-order line. */}
          {holidayStripOn() ? <HolidayStrip /> : <PreorderStrip />}
          {/* The engine's shell. No left sidebar (owner, 2026-12-06: "top navigation only"): the header's menus carry every section. */}
          <div className="mx-auto flex w-full max-w-shell flex-1">
            <main id="main" className="relative min-w-0 flex-1">
              <div className="page py-6">
                {/* Phones: the TCGplayer strip at the top, in the first screen (owner, 2026-12-10; components/PhoneTopAd.tsx). */}
                <PhoneTopAd />
                {SITE.priceAlerts && <SinceLastVisit />}
                {children}
              </div>
              {/* The gutter column (owner, 2026-11-25): a labelled TCGplayer column in the empty right side of a wide window. */}
              <GutterAds />
            </main>
            {/* Advertisers' box (owner, 2026-12-07): approved company ads, drawn in the browser; nothing while there are none. */}
            <SiteSponsorAds />
          </div>
          <Footer />
          {/* The takeover pop-up (owner, 2026-12-16): browser only, never Premium (SiteTakeover.tsx, lib/takeover-kit.ts). */}
          <SiteTakeover />
          {/* "Suggested for you" (owner, 2026-12-28): browser only, never Premium, behind the traffic gate (lib/suggest-panel.ts). */}
          <SuggestedForYou />
          <QuickView />
          {/* Rate us (owner, 2026-11-03): the corner card, asking only after real use; RiftCompare keeps the ratings. */}
          <RateCard />
          {/* The phone dock (PhoneDock.tsx): browser-only, after a scroll, narrow screens only; wide screens get the in-page ad block. */}
          <PhoneDockAds />
          {/* The phone bottom nav (BottomNav.tsx, owner 2026-11-18): SITE.bottomNav "optin" (?bn=1 only), "on" or "off" (the rollback). */}
          {(SITE.bottomNav ?? "off") !== "off" && <BottomNav mode={SITE.bottomNav ?? "off"} />}
        </PrefsProvider>
        <Analytics />
        <BuyClickTracker />
        <ReturnNudge />
        <ImageRescue />
        <LeaveNudge />
        <ShareArrival />
        <ReturnBeacon />
        <BxTracker />
      </body>
    </html>
  );
}
