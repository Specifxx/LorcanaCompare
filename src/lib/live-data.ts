// LIVE PRICES WITHOUT A RELEASE (owner, 2026-12-03; ported from MTG Compare, src/lib/public-data/live.ts). SERVER ONLY.
//
// Every import still commits data/ to main (a build bundles it, so a fresh instance always has a snapshot), and ALSO force-pushes
// the public snapshot folders (data/public, data/history, data/store-lows), gzipped, to the `live-data` branch
// (scripts/publish-live-data.sh):
//
//   live-data/manifest.json                    { v, generatedAt, stamp, files }
//   live-data/snap/<stamp>/<file>.gz           every .json under those folders
//
// A running instance checks the manifest at most once every CHECK_MS (layout.tsx awaits ensureLiveData() before any page reads
// data, so a page always reads the newest snapshot it can reach). When the manifest names a newer snapshot, the files are
// downloaded to /tmp, checked and swapped in: dataRoot() then points at the downloaded copy, and every reader that caches per
// root rebuilds from it. Anything that fails keeps the snapshot already served: a GitHub hiccup never empties a page.
//
// Pages sit in Vercel's CDN for a day, tagged LIVE_CACHE_TAG (next.config.js). After the import publishes, the workflow waits for
// GitHub's raw CDN and calls /api/live-data?purge=1, which loads the new snapshot and marks that tag stale (invalidateByTag).
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { gunzipSync } from "node:zlib";

export const LIVE_CACHE_TAG = "prices";
/** The folders under data/ that the live snapshot carries: what the pages read. Everything else stays in the build's bundle. */
export const LIVE_DIRS = ["public", "store-lows"] as const;
const CHECK_MS = 2 * 60 * 1000;
const PURGE_WINDOW_MS = 90 * 60 * 1000;
const FETCH_TIMEOUT_MS = 20_000;

export interface LiveManifest {
  v: 1;
  generatedAt: string;
  stamp: string;
  files: string[];
}

type State = {
  dir: string | null;
  generatedAt: string | null;
  checkedAt: number;
  inflight: Promise<void> | null;
  check: string;
  purged: Set<string>;
};
const g = globalThis as unknown as { __liveData?: State };
const state = (): State => (g.__liveData ??= { dir: null, generatedAt: null, checkedAt: 0, inflight: null, check: "not checked", purged: new Set() });

/** On by default on Vercel; LIVE_DATA=off turns it off, LIVE_DATA=on turns it on elsewhere. Never in tests or the exporters. */
export function liveDataEnabled(env: Record<string, string | undefined> = process.env): boolean {
  if (env.PUBLIC_DATA_DIR) return false;
  const v = (env.LIVE_DATA || "").trim().toLowerCase();
  if (v === "off" || v === "0") return false;
  return v === "on" || v === "1" || env.VERCEL === "1";
}

/** The data/ folder every reader reads: the newest downloaded snapshot, else the build's own data/. */
export function dataRoot(): string {
  return state().dir ?? path.join(process.cwd(), "data");
}

function rawBase(): string {
  return (process.env.LIVE_DATA_RAW_BASE || "https://raw.githubusercontent.com/Specifxx/LorcanaCompare/live-data").replace(/\/+$/, "");
}

const SAFE_FILE = /^(public|store-lows)\/[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)*\.json$/;

/** A manifest this code can load: right shape, safe relative paths in the live folders only. */
export function isLiveManifest(x: unknown): x is LiveManifest {
  const m = x as LiveManifest;
  return (
    !!m &&
    m.v === 1 &&
    typeof m.generatedAt === "string" &&
    Number.isFinite(Date.parse(m.generatedAt)) &&
    typeof m.stamp === "string" &&
    /^[0-9A-Za-z-]{1,40}$/.test(m.stamp) &&
    Array.isArray(m.files) &&
    m.files.includes("public/meta.json") &&
    m.files.every((f) => typeof f === "string" && SAFE_FILE.test(f))
  );
}

/** True when `candidate` is strictly newer than `current` (null: nothing served yet). */
export function isNewer(candidate: string, current: string | null): boolean {
  if (!current) return true;
  return Date.parse(candidate) > Date.parse(current);
}

/**
 * One uncached GET over node's own client, never `fetch`. Next patches fetch, and a `cache: "no-store"` fetch while a statically
 * prerendered page or sitemap regenerates makes Next throw "Page changed from static to dynamic at runtime": the visitor (Google
 * and Bing included) got HTTP 500 until another request had already done this check (found 2026-12-22; tests/live-data-static.test.ts).
 */
function get(url: string, signal: AbortSignal): Promise<Buffer> {
  const where = url.replace(/\?.*$/, "");
  return new Promise((resolve, reject) => {
    const client = url.startsWith("http://") ? http : https;
    const req = client.get(url, { signal, headers: { "user-agent": "live-data" } }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`${where}: HTTP ${res.statusCode}`));
        return;
      }
      const parts: Buffer[] = [];
      res.on("data", (c: Buffer) => parts.push(c));
      res.on("end", () => (res.complete ? resolve(Buffer.concat(parts)) : reject(new Error(`${where}: cut off`))));
      res.on("error", reject);
    });
    req.on("error", reject);
  });
}

function liveRoot(): string {
  return path.join(process.env.LIVE_DATA_TMP || "/tmp", "gundam-live-data");
}

async function load(m: LiveManifest, signal: AbortSignal): Promise<string> {
  const dir = path.join(liveRoot(), m.stamp);
  const tmp = `${dir}.part-${process.pid}-${Date.now()}`;
  fs.mkdirSync(tmp, { recursive: true });
  try {
    const queue = [...m.files];
    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        const gz = await get(`${rawBase()}/snap/${m.stamp}/${f}.gz`, signal);
        const out = path.join(tmp, f);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, gz.length > 2 && gz[0] === 0x1f && gz[1] === 0x8b ? gunzipSync(gz) : gz);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    const meta = JSON.parse(fs.readFileSync(path.join(tmp, "public", "meta.json"), "utf8")) as { updatedAt?: string };
    if (meta.updatedAt !== m.generatedAt) throw new Error("downloaded meta.json does not match the manifest");
    fs.rmSync(dir, { recursive: true, force: true });
    fs.renameSync(tmp, dir);
  } catch (err) {
    fs.rmSync(tmp, { recursive: true, force: true });
    throw err;
  }
  for (const name of fs.readdirSync(liveRoot())) if (name !== m.stamp && !name.includes(".part-")) fs.rmSync(path.join(liveRoot(), name), { recursive: true, force: true });
  return dir;
}

function serve(dir: string, generatedAt: string, how: string): void {
  const s = state();
  s.dir = dir;
  s.generatedAt = generatedAt;
  s.check = how;
}

async function check(): Promise<void> {
  const s = state();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), FETCH_TIMEOUT_MS);
  try {
    const m = JSON.parse((await get(`${rawBase()}/manifest.json?t=${Date.now()}`, ac.signal)).toString("utf8")) as unknown;
    if (!isLiveManifest(m)) {
      s.check = "manifest not readable by this code";
      return;
    }
    if (!isNewer(m.generatedAt, s.generatedAt)) {
      s.check = `up to date (${m.generatedAt})`;
      return;
    }
    const dir = await load(m, ac.signal);
    serve(dir, m.generatedAt, `loaded ${m.generatedAt}`);
    console.log(`[live-data] serving ${m.generatedAt} (was ${s.generatedAt ?? "the bundle"})`);
  } catch (err) {
    s.check = `failed: ${(err as Error).message}`;
    console.warn(`[live-data] check failed, keeping ${s.generatedAt ?? "the bundle"}: ${(err as Error).message}`);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Make sure this instance serves the newest published snapshot (at most one manifest read per CHECK_MS; concurrent callers
 * share it). Never throws. `force` checks now whatever the clock says.
 */
export async function ensureLiveData(opts: { force?: boolean } = {}): Promise<void> {
  if (!liveDataEnabled()) return;
  const s = state();
  if (s.inflight) return s.inflight;
  if (!opts.force && Date.now() - s.checkedAt < CHECK_MS) return;
  s.checkedAt = Date.now();
  s.inflight = check().finally(() => {
    s.inflight = null;
  });
  return s.inflight;
}

export function liveStatus() {
  const s = state();
  return { served: s.generatedAt, from: s.dir ? ("live" as const) : ("bundled" as const), check: s.check, checkedAt: s.checkedAt ? new Date(s.checkedAt).toISOString() : null };
}

/** Load one named snapshot now (the publish script names it), so the instance that answers never re-reads a stale manifest. */
export async function ensureSnapshot(stamp: string, generatedAt: string): Promise<void> {
  if (!liveDataEnabled()) return;
  const s = state();
  if (s.inflight) await s.inflight;
  if (!isNewer(generatedAt, s.generatedAt)) return;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), FETCH_TIMEOUT_MS);
  try {
    const files = JSON.parse((await get(`${rawBase()}/snap/${stamp}/files.json`, ac.signal)).toString("utf8")) as unknown;
    const manifest = { v: 1 as const, generatedAt, stamp, files: files as string[] };
    if (!isLiveManifest(manifest)) throw new Error(`snap/${stamp}/files.json is not a file list this code reads`);
    const dir = await load(manifest, ac.signal);
    serve(dir, generatedAt, `loaded ${generatedAt} (named by the publish)`);
    console.log(`[live-data] serving ${generatedAt} (named by the publish)`);
  } catch (err) {
    s.check = `failed: ${(err as Error).message}`;
    console.warn(`[live-data] named snapshot ${stamp} failed: ${(err as Error).message}`);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Mark every CDN-held page stale so it re-renders with the snapshot just loaded. Only for exactly the snapshot the publish named,
 * younger than PURGE_WINDOW_MS, once per snapshot per instance: the public route that calls it cannot empty the cache at will.
 */
export async function purgeIfNew(generatedAt?: string): Promise<string> {
  const s = state();
  if (!s.dir || !s.generatedAt) return "skipped: serving the bundle";
  if (generatedAt && s.generatedAt !== generatedAt) return `skipped: serving ${s.generatedAt}, not ${generatedAt}`;
  if (Date.now() - Date.parse(s.generatedAt) > PURGE_WINDOW_MS) return "skipped: snapshot older than the purge window";
  if (s.purged.has(s.generatedAt)) return `already purged for ${s.generatedAt}`;
  try {
    const { invalidateByTag } = await import("@vercel/functions");
    await invalidateByTag(LIVE_CACHE_TAG);
    s.purged.add(s.generatedAt);
    return `purged ${LIVE_CACHE_TAG} for ${s.generatedAt}`;
  } catch (err) {
    return `purge failed: ${(err as Error).message}`;
  }
}
