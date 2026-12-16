import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { SearchBox } from "./SearchBox";
import { MarketPicker, ThemeToggle } from "./ClientPrefs";
import { CartHeaderLink } from "./cart/CartHeaderLink";
import { navGroups, phoneNav } from "@/lib/nav";
import { shopNav } from "@/lib/shop-nav";
import { HeaderMenus } from "./HeaderMenus";
import { MobileMenu } from "./MobileMenu";
import { AccountHeaderLink, PremiumHeaderLink } from "./premium/AccountHeaderLink";
import { historyOn } from "@/lib/data";
import { holidayNav } from "@/lib/holiday-nav";

// The top bar: the search, the region and the theme. From lg up the logo and
// the navigation live in the left rail (SideNav.tsx), and this bar sits to the
// right of it; below lg it carries the logo, a search row and a scrolling row
// of the main sections (lib/nav.ts).
export function Header() {
  const sale = holidayNav();
  const shop = shopNav();
  const opts = { history: historyOn(), sale, shop: shop.groups };
  const nav = phoneNav(opts);
  return (
    <>
    {/* Below lg only the bar and the phone search stay pinned; the row of sections scrolls with the page (design pass
        2026-12-16: the pinned header was three rows, 150px+ of a phone screen; the bottom bar keeps Home, Search and Deals). */}
    <header className="sticky top-0 z-50 border-ink-800/70 bg-ink-950/85 backdrop-blur lg:border-b">
      <div className="relative mx-auto flex max-w-7xl items-center gap-2 px-4 py-2.5 sm:gap-4">
        <Link href="/" className="flex min-w-0 shrink items-center gap-2 overflow-x-clip whitespace-nowrap font-display text-base font-black leading-none sm:shrink-0 sm:overflow-visible sm:text-lg" aria-label={`${SITE.name} home`}>
          <span className="relative inline-flex shrink-0 xmas-cap">
            <img src="/icon.svg" alt={`${SITE.name} logo`} width={34} height={34} className="h-[30px] w-[30px] shrink-0 rounded-xl sm:h-[34px] sm:w-[34px]" />
          </span>
          <span className="wordmark">{SITE.wordmark[0]}</span> <span className="hidden text-fg min-[440px]:inline">{SITE.wordmark[1]}</span>
          <span className="season-only ml-1 inline" aria-hidden>🎃</span>
        </Link>
        <div className="hidden min-w-0 flex-1 md:block lg:max-w-xl xl:min-w-[14rem]">
          <SearchBox />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {sale && <Link href={sale.href} className="hidden rounded-full px-3 py-1.5 text-sm font-semibold text-brand-400 hover:bg-ink-800 lg:inline-block">{sale.label}</Link>}
          {/* xl: Cards, Sets and Sealed open dropdowns (lib/shop-nav.ts); lg has only the short row. The logo shows at every width: the left rail that carried it from lg is gone (2026-12-07). */}
          <HeaderMenus menus={shop.menus} />
          <Link href="/tools/deal-finder" className="hidden rounded-full px-3 py-1.5 text-sm text-fg/85 hover:bg-ink-800 2xl:inline-block">Deals</Link>
          <Link href="/sealed" className="hidden rounded-full px-3 py-1.5 text-sm text-fg/85 hover:bg-ink-800 lg:inline-block xl:hidden">Sealed</Link>
          <Link href="/blog" className="hidden rounded-full px-3 py-1.5 text-sm text-fg/85 hover:bg-ink-800 lg:inline-block xl:hidden 2xl:inline-block">Guides</Link>
          <Link href="/tools" className="hidden rounded-full px-3 py-1.5 text-sm text-fg/85 hover:bg-ink-800 lg:inline-block xl:hidden 2xl:inline-block">Tools</Link>
          <MarketPicker />
          {/* Day/night sits in the phone menu below sm, so Sign in fits beside the name (2026-11-19). */}
          <span className="hidden sm:contents">
            <ThemeToggle />
          </span>
          {/* Sign in and Premium (owner, 2026-11-19: "the login/signup button should be visible for all sites", "premium should also be visible"; 2026-12-15: at every width, the gold star alone below md and at lg). */}
          <PremiumHeaderLink word="hidden md:inline lg:hidden xl:inline" />
          <AccountHeaderLink />
          {/* The cart list (components/cart, owner 2026-11-06), with its count: here from md, beside the search on phones. */}
          <CartHeaderLink className="hidden text-fg/85 md:inline-flex" />
        </div>
      </div>
      {/* Phones search too: on RiftCompare search is the most-used control. */}
      <div className="flex items-center gap-2 px-4 pb-2 md:hidden">
        <div className="min-w-0 flex-1">
          <SearchBox />
        </div>
        <CartHeaderLink className="text-fg/85" />
      </div>
    </header>
      <nav className="flex items-center gap-1 overflow-x-auto border-b border-ink-800/70 bg-ink-950 px-4 pb-1.5 lg:hidden" aria-label="Main">
        <MobileMenu groups={navGroups(opts)} />
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="inline-flex min-h-10 shrink-0 items-center rounded-full px-3 text-sm text-fg/85 transition-colors hover:bg-ink-800">
            {n.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
