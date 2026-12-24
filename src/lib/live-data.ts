// LIVE PRICES WITHOUT A RELEASE (owner, 2026-12-03; ported from MTG Compare, src/lib/public-data/live.ts). SERVER ONLY.
//
// Every import still commits data/ to main (a build bundles it, so a fresh instance always has a snapshot), and ALSO force-pushes
// the public snapshot folders (LIVE_DIRS), gzipped, to the `live-data` branch (scripts/publish-live-data.sh):
//
//   live-data/manifest.json                    { v, generatedAt, stamp, files }
//   live-data/snap/<stamp>/<file>.gz           every .json under those folders
//
// A running instance checks the manifest at most once every CHECK_MS (layout.tsx awaits ensureLiveData() before any page reads
// data, so a page always reads the newest snapshot it can reach). When the manifest names a snapshot newer than the one served (the
// build's own to begin with), the files are downloaded to /tmp, checked and swapped in: dataRoot() then points at the downloaded
// copy, and every reader that caches per root rebuilds from it. Anything that fails keeps the snapshot already served: a GitHub
// hiccup never empties a page.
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

/** The build's own data/: a whole snapshot, and the only place of what no live snapshot carries (the price history). */
export function bundledRoot(): string {
  return path.join(process.cwd(), "data");
}

/** The data/ folder every reader reads: the newest downloaded snapshot, else the build's own data/. */
export function dataRoot(): string {
  return state().dir ?? bundledRoot();
}

/**
 * When the prices served now were read: the downloaded snapshot's time, else the build's own. A release is built from the import it
 * publishes, so a new build has nothing to download, and a manifest GitHub still holds from yesterday never replaces its prices.
 */
function servedAt(): string | null {
  const s = state();
  if (s.generatedAt) return s.generatedAt;
  try {
    return (JSON.parse(fs.readFileSync(path.join(bundledRoot(), "public", "meta.json"), "utf8")) as { updatedAt?: string }).updatedAt ?? null;
  } catch {
    return null;
  }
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

/**
 * Download a snapshot into a folder of its own. Never one folder per snapshot: a build draws its pages in several processes that share
 * /tmp, and one of them replacing the folder another was reading left that one without a catalogue, so its pages went out empty and
 * stayed so for a day (Gundam Compare's Boxing Day page, 2026-12-24; tests/live-data-folder.test.ts).
 */
async function load(m: LiveManifest, signal: AbortSignal): Promise<string> {
  fs.mkdirSync(liveRoot(), { recursive: true });
  const dir = fs.mkdtempSync(path.join(liveRoot(), `${m.stamp}-`));
  try {
    const queue = [...m.files];
    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        const gz = await get(`${rawBase()}/snap/${m.stamp}/${f}.gz`, signal);
        const out = path.join(dir, f);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, gz.length > 2 && gz[0] === 0x1f && gz[1] === 0x8b ? gunzipSync(gz) : gz);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    const meta = JSON.parse(fs.readFileSync(path.join(dir, "public", "meta.json"), "utf8")) as { updatedAt?: string };
    if (meta.updatedAt !== m.generatedAt) throw new Error("downloaded meta.json does not match the manifest");
  } catch (err) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw err;
  }
  return dir;
}

function serve(dir: string, generatedAt: string, how: string): void {
  const s = state();
  const before = s.dir;
  s.dir = dir;
  s.generatedAt = generatedAt;
  s.check = how;
  // Keep /tmp small: only the folder this process itself served until now, which nobody else reads.
  if (before) fs.rmSync(before, { recursive: true, force: true });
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
    const was = servedAt();
    if (!isNewer(m.generatedAt, was)) {
      s.check = `up to date (${was})`;
      return;
    }
    const dir = await load(m, ac.signal);
    serve(dir, m.generatedAt, `loaded ${m.generatedAt}`);
    console.log(`[live-data] serving ${m.generatedAt} (was ${was ?? "nothing"})`);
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
  return { served: servedAt(), from: s.dir ? ("live" as const) : ("bundled" as const), check: s.check, checkedAt: s.checkedAt ? new Date(s.checkedAt).toISOString() : null };
}

/** Load one named snapshot now (the publish script names it), so the instance that answers never re-reads a stale manifest. */
export async function ensureSnapshot(stamp: string, generatedAt: string): Promise<void> {
  if (!liveDataEnabled()) return;
  const s = state();
  if (s.inflight) await s.inflight;
  if (!isNewer(generatedAt, servedAt())) return;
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
  // The release that came with this import is already live: it drew every page with these prices, so none is stale.
  if (!s.dir && generatedAt && servedAt() === generatedAt) return `nothing to purge: built with ${generatedAt}`;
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
