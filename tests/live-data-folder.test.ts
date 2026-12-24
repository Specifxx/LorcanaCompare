// The downloaded price snapshot (src/lib/live-data.ts) beside the build's own data/. On 24 December 2026 Gundam Compare's Boxing Day,
// pre-order and price-moves pages were live without a product: a build draws its pages in several processes that share /tmp, and one of
// them replaced the snapshot folder another was reading. And the Hot 100 had no chart on any process that had a snapshot, because the
// price history is not part of one. Everything here is made up: a build with its own data/ and a small server in GitHub's place.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { bundledRoot, dataRoot, ensureLiveData, ensureSnapshot, liveStatus, purgeIfNew } from "../src/lib/live-data";
import { hotInputs, products } from "../src/lib/data";

const SCRIPT = fs.readFileSync(path.join(__dirname, "../scripts/publish-live-data.sh"), "utf8");
const DAY1 = "2026-12-22T22:55:00.000Z";
const DAY2 = "2026-12-23T22:55:00.000Z";
const DAY3 = "2026-12-24T22:55:00.000Z";

const home = process.cwd();
const saved = { ...process.env };
const work = fs.mkdtempSync(path.join(os.tmpdir(), "live-folder-"));
const g = globalThis as { __liveData?: unknown };

/** What GitHub serves: one snapshot, whose only product is named after its day. */
const raw = new Map<string, Buffer>();
let asked: string[] = [];
const server = http.createServer((req, res) => {
  const file = (req.url ?? "").split("?")[0].slice(1);
  asked.push(file);
  const body = raw.get(file);
  res.statusCode = body ? 200 : 404;
  res.end(body);
});

const catalog = (day: string) => ({ generatedAt: day, sets: [], products: [{ id: 1, slug: "a-box", name: `Box of ${day.slice(0, 10)}`, setId: 7, kind: "sealed" }] });
const stampOf = (day: string) => `${day.slice(0, 10)}-ab12cd`;

function publish(day: string): void {
  raw.clear();
  const files = { "public/meta.json": { updatedAt: day }, "public/catalog.json": catalog(day), "public/summary.json": {} };
  for (const [f, body] of Object.entries(files)) raw.set(`snap/${stampOf(day)}/${f}.gz`, gzipSync(JSON.stringify(body)));
  raw.set(`snap/${stampOf(day)}/files.json`, Buffer.from(JSON.stringify(Object.keys(files))));
  raw.set("manifest.json", Buffer.from(JSON.stringify({ v: 1, generatedAt: day, stamp: stampOf(day), files: Object.keys(files) })));
}

/** The build's own data/: its prices, and the price history that no snapshot carries. */
function build(day: string): void {
  for (const [f, body] of Object.entries({ "public/meta.json": { updatedAt: day }, "public/catalog.json": catalog(day), "history/7.json": { 1: [[20000, 5000], [20007, 6000]] } })) {
    const file = path.join(work, "data", f);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(body));
  }
}

/** Run something as another process of the same build: the same code and the same /tmp, with a memory of its own. */
async function asAnotherProcess<T>(run: () => Promise<T>): Promise<T> {
  const mine = g.__liveData;
  g.__liveData = undefined;
  try {
    return await run();
  } finally {
    g.__liveData = mine;
  }
}

before(async () => {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  delete process.env.PUBLIC_DATA_DIR;
  process.env.LIVE_DATA = "on";
  process.env.LIVE_DATA_RAW_BASE = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  fs.mkdirSync(path.join(work, "data"), { recursive: true });
  process.chdir(work);
});
beforeEach(() => {
  g.__liveData = undefined;
  asked = [];
  process.env.LIVE_DATA_TMP = fs.mkdtempSync(path.join(work, "tmp-"));
});
after(() => {
  process.chdir(home);
  process.env = saved;
  server.close();
  fs.rmSync(work, { recursive: true, force: true });
});

test("a release built with the published prices downloads nothing", async () => {
  build(DAY2);
  publish(DAY2);
  await ensureLiveData({ force: true });
  assert.deepEqual(asked, ["manifest.json"]);
  assert.equal(dataRoot(), bundledRoot());
  assert.deepEqual([liveStatus().served, liveStatus().from], [DAY2, "bundled"]);
});

test("yesterday's snapshot, still named by GitHub's cache, never replaces a newer build", async () => {
  build(DAY2);
  publish(DAY1);
  await ensureLiveData({ force: true });
  assert.equal(liveStatus().served, DAY2);
  assert.equal(products()[0].name, "Box of 2026-12-23");
});

test("a process never touches the folder another one reads", async () => {
  build(DAY1);
  publish(DAY2);
  await ensureLiveData({ force: true });
  const mine = dataRoot();
  assert.notEqual(mine, bundledRoot());
  const catalogue = path.join(mine, "public", "catalog.json");
  const file = fs.statSync(catalogue).ino;

  await asAnotherProcess(async () => {
    await ensureLiveData({ force: true }); // the same snapshot
    const theirs = dataRoot();
    assert.notEqual(theirs, mine);
    assert.equal(fs.statSync(catalogue).ino, file, "the other process replaced the folder this one reads");
    publish(DAY3);
    await ensureLiveData({ force: true }); // a newer one
    assert.equal(liveStatus().served, DAY3);
    assert.equal(fs.existsSync(theirs), false, "a process clears up the folder it served itself");
  });

  assert.equal(fs.statSync(catalogue).ino, file, "the other process removed the folder this one reads");
  assert.equal(products()[0].name, "Box of 2026-12-23");
});

test("a download that fails keeps the prices served", async () => {
  build(DAY1);
  publish(DAY2);
  raw.delete(`snap/${stampOf(DAY2)}/public/catalog.json.gz`);
  await ensureLiveData({ force: true });
  assert.match(liveStatus().check, /^failed: .*HTTP 404/);
  assert.equal(products()[0].name, "Box of 2026-12-22");
});

test("with a snapshot served, the price history still comes from the build", async () => {
  build(DAY1);
  publish(DAY2);
  await ensureLiveData({ force: true });
  assert.equal(liveStatus().from, "live");
  assert.deepEqual(
    hotInputs().map((x) => [x.item.name, x.series?.length]),
    [["Box of 2026-12-23", 2]],
  );
});

test("when the release of the same import is live already, the publish step has nothing to purge", async () => {
  build(DAY2);
  publish(DAY2);
  await ensureSnapshot(stampOf(DAY2), DAY2);
  assert.deepEqual(asked, []);
  assert.equal(await purgeIfNew(DAY2), `nothing to purge: built with ${DAY2}`);
  assert.match(SCRIPT, /\*"built with \$GEN"\*\) exit 0/, "scripts/publish-live-data.sh takes that answer for a yes");
  // A build older than the snapshot named is a different matter.
  assert.equal(await purgeIfNew(DAY3), "skipped: serving the bundle");
});
