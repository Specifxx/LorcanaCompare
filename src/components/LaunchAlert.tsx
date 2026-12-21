"use client";
// The pre-order page's launch alert (lib/launch.ts, owner 2026-12-21). A watch on RiftCompare's shared alert service for the feed
// item "launch:<set slug>", which the feed publishes only after the street date: one email when the set's booster box is in stock
// in the visitor's market, at or under its published MSRP where there is one (none yet: the form says so). This site keeps no
// address. Events fire on a submit only.
import { useState, type FormEvent } from "react";
import { track } from "@vercel/analytics";
import { useMarket } from "./ClientPrefs";
import { ALERT_PRIVACY, ALERT_SERVICE } from "./PriceAlertForm";
import { money } from "@/lib/format";
import { CURRENCY, MARKET_LABEL, type Market } from "@/lib/site-types";

type State = { status: "idle" | "sending" } | { status: "done"; confirm: boolean } | { status: "error"; message: string };

export function LaunchAlert({ site, setSlug, setName, msrp, released, publisher }: { site: string; setSlug: string; setName: string; msrp: Partial<Record<Market, number>>; released: boolean; publisher: string }) {
  const { market } = useMarket();
  const [state, setState] = useState<State>({ status: "idle" });
  const target = msrp[market] ?? null;
  const place = MARKET_LABEL[market];
  const when = released ? "" : " from release day";
  const promise =
    target != null
      ? `One email${when}, the moment a store in ${place} has a ${setName} booster box in stock at or under MSRP (${money(target, CURRENCY[market])}).`
      : `${publisher} hasn't published a box MSRP for ${setName} in ${place}, so we'll send one email${when}, the moment a store there has a booster box in stock, with its price.`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (String(f.get("website") ?? "")) return setState({ status: "done", confirm: true });
    setState({ status: "sending" });
    track("launch_alert_submit", { region: market, set: setSlug, msrp: target != null });
    try {
      const r = await fetch(ALERT_SERVICE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site, productId: `launch:${setSlug}`, region: market, email: String(f.get("email") ?? ""), ...(target != null ? { kind: "price", targetCents: target } : { kind: "restock" }) }),
        credentials: "omit",
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; status?: string; error?: string };
      if (r.ok && j.ok) {
        track("alert_created", { region: market, weekly: false, from: "launch" });
        setState({ status: "done", confirm: j.status !== "active" });
      } else setState({ status: "error", message: j.error || "Couldn't save your alert. Please try again." });
    } catch {
      setState({ status: "error", message: "Couldn't save your alert. Check your connection and try again." });
    }
  }

  if (state.status === "done") {
    return (
      <div role="status" className="card-surface max-w-3xl p-4">
        <strong>{state.confirm ? "Check your inbox to confirm." : "Done. Your alert is on."}</strong>
        <p className="mt-1 text-sm text-muted">{state.confirm ? "One click in the email we just sent, then: " : ""}{promise}</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="card-surface max-w-3xl p-4" data-launch-alert={setSlug}>
      <label htmlFor="launch-email" className="block font-semibold">
        {target != null ? `Tell me when ${setName} is in stock under MSRP` : `Tell me when ${setName} is in stock`}
      </label>
      <p className="mt-1 text-sm text-muted">{promise}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input id="launch-email" name="email" type="email" required autoComplete="email" placeholder="Your email address" className="min-h-11 flex-1 rounded-lg border border-white/15 bg-transparent px-3 text-sm" />
        <button type="submit" disabled={state.status === "sending"} className="btn-primary min-h-11">
          {state.status === "sending" ? "Saving…" : "Notify me"}
        </button>
      </div>
      <div style={{ position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" }} aria-hidden="true">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state.status === "error" && (
        <p role="alert" className="mt-2 text-sm text-red-400">
          {state.message}
        </p>
      )}
      <p className="mt-2 text-xs text-muted">
        Free, no account. We email once to confirm, then once when it&rsquo;s true. Every email has a stop link. Sent by our shared alert service (
        <a href={ALERT_PRIVACY} className="underline">privacy</a>).
      </p>
    </form>
  );
}
