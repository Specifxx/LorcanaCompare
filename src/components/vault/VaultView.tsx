"use client";

// /collection: the visitor's collection (src/lib/vault.ts), valued from this site's static /collection-prices.json. One total per
// market (prices are never converted), the change since the items were added, the change since the last look, and a
// share line with the real totals.
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  collectionCsv,
  formatMoney,
  itemKey,
  lastLook,
  onVaultChange,
  pctChange,
  readDays,
  readVault,
  recordDay,
  addItem,
  shareText,
  sinceAdded,
  totalsByMarket,
  valueItems,
  writeDays,
  writeVault,
  type DayTotal,
  type MarketTotal,
  type PriceFile,
  type ValuedItem,
  type VaultItem,
} from "@/lib/vault";
import { track as trackShare } from "@vercel/analytics";
import { BinderButton } from "@/components/binder/Binder";
import { sealedGroup, type BinderItem } from "@/lib/binder";
import { VAULT_SITE } from "./vault-config";
import { cardLink, cardModel, drawCard, saveBlob } from "./collection-card";
import { AddBox, CollectionGrid, MoversPanel, SinceBoughtPanel, type AddHit } from "./VaultBoard";
import { searchToAdd } from "./vault-search";
import { weekChange, withWeek } from "@/lib/vault-board";
import { useMarket } from "@/components/ClientPrefs";
import { usePremium } from "@/components/premium/usePremium";
import { MEMBER_HISTORY_DAYS } from "@/lib/premium-member";

/** The same list as pockets of the binder (components/binder/Binder.tsx): what this page shows, with this page's prices and links. */
const binderItem = (i: ValuedItem): BinderItem => ({
  id: itemKey(i),
  name: i.name,
  sub: `${i.market} stores`,
  image: i.image,
  group: sealedGroup(i.name),
  kind: "sealed",
  qty: i.qty,
  value: i.nowCents != null ? formatMoney(i.nowCents, i.currency) : null,
  cents: i.nowCents,
  market: i.market,
  links: [{ label: "See prices", href: i.href }],
});

function Change({ from, to, currency, label }: { from: number; to: number; currency: string; label: string }) {
  const pct = pctChange(from, to);
  const diff = to - from;
  if (pct == null) return null;
  const cls = diff > 0 ? "is-up" : diff < 0 ? "is-down" : "";
  return (
    <span className={`ce-vault-change ${cls}`}>
      {diff > 0 ? "▲" : diff < 0 ? "▼" : "•"} {formatMoney(Math.abs(diff), currency)} ({pct > 0 ? "+" : ""}
      {pct}%) {label}
    </span>
  );
}

function Spark({ days, market }: { days: DayTotal[]; market: string }) {
  const pts = days.filter((x) => x.m === market);
  if (pts.length < 2) return <p className="ce-vault-muted">Your value history builds one point a day, each day you open this page. Come back tomorrow.</p>;
  const lo = Math.min(...pts.map((p) => p.c));
  const hi = Math.max(...pts.map((p) => p.c));
  const span = hi - lo || 1;
  const d = pts.map((p, n) => `${n ? "L" : "M"}${((n / (pts.length - 1)) * 300).toFixed(1)} ${(46 - ((p.c - lo) / span) * 40).toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 300 52" role="img" aria-label={`Collection value, ${pts.length} days`} className="mt-2 h-14 w-full max-w-md" preserveAspectRatio="none">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Signed out: what the collection does, and the way in. */
function CollectionSignIn() {
  return (
    <div className="ce-vault-empty">
      <p>
        <strong>Sign in to start your collection.</strong> Add every box, deck and kit you own with <em>I own this</em>, and see what it is worth
        today and how much it has moved since you added it.
      </p>
      <p className="ce-vault-muted">A free account, no password: Google, Discord or an emailed link. Premium adds a year of value history and a spreadsheet export.</p>
      <a className="ce-vault-btn" href="/account?next=/collection">
        Sign in or create a free account
      </a>
    </div>
  );
}

export function VaultView() {
  const premium = usePremium();
  const member = premium.status === "member";
  const [items, setItems] = useState<VaultItem[] | null>(null);
  const [file, setFile] = useState<PriceFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const { market } = useMarket();

  useEffect(() => {
    const sync = () => setItems(readVault());
    sync();
    fetch("/collection-prices.json", { credentials: "omit" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: PriceFile) => setFile(j))
      .catch(() => setFailed(true));
    return onVaultChange(sync);
  }, []);

  const valued = useMemo(() => withWeek(items ? valueItems(items, file) : [], file), [items, file]);
  const totals = useMemo(() => totalsByMarket(valued), [valued]);
  const binder = useMemo(() => valued.map(binderItem), [valued]);

  // The previous look, read once before today's totals are recorded over it.
  const [prevDays] = useState<DayTotal[]>(() => (typeof window === "undefined" ? [] : readDays()));
  useEffect(() => {
    if (!file || !totals.length) return;
    let next = readDays();
    for (const t of totals) if (t.nowCents > 0) next = recordDay(next, t.market, t.nowCents, new Date(), member ? MEMBER_HISTORY_DAYS : undefined);
    writeDays(next);
    // once per load of the price file
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, member]);

  // My collection needs an account (owner, 2026-11-19: "you can only use my collection if you are signed in"). The list itself still
  // lives in this browser; signing in is what opens it.
  if (premium.status === "loading" || items == null) return <p className="ce-vault-muted">Loading your collection…</p>;
  if (premium.status === "out") return <CollectionSignIn />;
  const add = ({ sub: _sub, ...item }: AddHit) => {
    writeVault(addItem(readVault(), item));
    trackShare("vault_add", { from: "collection" });
  };
  const addBox = <AddBox search={(q) => searchToAdd(q, market, file)} onAdd={add} placeholder="Search a box, trove or deck" hint="Tap one to add it." />;
  if (!items.length)
    return (
      <div className="ce-vault-empty">
        <p>
          <strong>Your collection is empty.</strong> Search for something you own and tap it. This page then shows what everything is worth at
          today&apos;s store prices, and how much it has moved since you bought it.
        </p>
        {addBox}
        <p className="ce-vault-muted">The list stays in this browser. Nothing in it is sent to us.</p>
      </div>
    );

  // The collection value card (collection-card.ts): a picture of these totals drawn in this browser, shared as a file
  // where the phone can, else saved, with the tracked link copied. Counted only when it really went out.
  const share = async (t: MarketTotal, since: { from: number; to: number } | null) => {
    const url = cardLink(location.origin);
    const text = `${shareText(VAULT_SITE.name, VAULT_SITE.what, t, since)} ${url}`;
    const pct = since ? pctChange(since.from, since.to) : null;
    const top = valued
      .filter((i) => i.market === t.market && i.nowCents != null)
      .sort((a, b) => (b.nowCents ?? 0) * b.qty - (a.nowCents ?? 0) * a.qty)
      .slice(0, 3)
      .map((i) => ({ name: i.qty > 1 ? `${i.qty} × ${i.name}` : i.name, price: formatMoney((i.nowCents ?? 0) * i.qty, i.currency) }));
    const blob = await drawCard(
      cardModel({
        site: VAULT_SITE.name,
        what: VAULT_SITE.what,
        host: location.host.replace(/^www\./, ""),
        total: formatMoney(t.nowCents, t.currency),
        change: since && pct ? { up: since.to > since.from, text: `${formatMoney(Math.abs(since.to - since.from), t.currency)} (${pct > 0 ? "+" : ""}${pct}%) since I added them` } : null,
        units: t.units,
        market: t.market,
        top,
        date: new Date(),
      }),
    );
    const file = blob ? new File([blob], "my-collection.png", { type: "image/png" }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        trackShare("share", { kind: "collection", how: "image" });
        return;
      }
      if (navigator.share) {
        await navigator.share({ text });
        trackShare("share", { kind: "collection", how: "text" });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    if (file) saveBlob(file, `my-collection-${new Date().toISOString().slice(0, 10)}.png`);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* the saved picture still carries the address */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3500);
    trackShare("share", { kind: "collection", how: file ? "saved" : "copy" });
  };

  return (
    <div className="ce-vault">
      {failed && <p className="ce-vault-muted">Today&apos;s prices didn&apos;t load. Your list is safe; try again in a moment.</p>}
      <BinderButton
        items={binder}
        totals={totals.filter((t) => t.nowCents > 0).map((t) => formatMoney(t.nowCents, t.currency))}
        site={VAULT_SITE.name}
        onOpen={(n) => trackShare("binder_open", { items: n })}
      />
      {file &&
        totals.map((t) => {
          const since = sinceAdded(valued, t.market);
          const week = weekChange(valued, t.market);
          const prev = lastLook(prevDays, t.market);
          return (
            <Fragment key={t.market}>
            <section className="ce-vault-total" aria-label={`Collection value in ${t.market}`}>
              <div className="ce-vault-label">
                Worth today · {t.market} store prices, {t.currency}
              </div>
              <div className="ce-vault-big tabular">{formatMoney(t.nowCents, t.currency)}</div>
              <div className="ce-vault-moves">
                {week && <Change from={week.from} to={week.to} currency={t.currency} label="this week" />}
                {prev && <Change from={prev.c} to={t.nowCents} currency={t.currency} label={`since ${new Date(`${prev.d}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`} />}
              </div>
              <div className="ce-vault-muted">
                {t.units === 1 ? "1 item" : `${t.units} items`}
                {t.unpriced ? ` · ${t.unpriced} not in stock anywhere today, so not counted` : ""}
              </div>
              {member ? <Spark days={readDays()} market={t.market} /> : (
                <p className="ce-vault-muted">
                  <a href="/premium">Premium</a> keeps a year of value history and exports your collection to a spreadsheet.
                </p>
              )}
              <button type="button" className="ce-vault-btn" onClick={() => share(t, since)}>
                {copied ? "Picture saved, link copied" : "Share my collection"}
              </button>
            </section>
            <div className="ce-board-pair">
              <SinceBoughtPanel items={valued} market={t.market} currency={t.currency} />
              <MoversPanel items={valued} market={t.market} />
            </div>
            </Fragment>
          );
        })}
      {addBox}
      <CollectionGrid items={valued} ready={!!file} />
      {member && (
        <button
          type="button"
          className="ce-vault-btn"
          onClick={() => {
            const url = URL.createObjectURL(new Blob([collectionCsv(valued)], { type: "text/csv;charset=utf-8" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `${VAULT_SITE.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-collection-${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Export to spreadsheet (CSV)
        </button>
      )}
      <p className="ce-vault-muted">
        Values are the cheapest in-stock store price in each item&apos;s region today, the price you would pay to buy it again. They are not what a
        buyer would pay you. Prices are never converted between currencies.
      </p>
    </div>
  );
}
