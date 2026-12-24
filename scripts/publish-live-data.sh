#!/usr/bin/env bash
# Publishes the price snapshot to the `live-data` branch, where the RUNNING site picks it up without a release
# (src/lib/live-data.ts; owner, 2026-12-03). One orphan commit, force-pushed, so the branch is only ever the newest snapshot:
# manifest.json plus snap/<stamp>/<file>.gz for every .json under data/public and data/store-lows, then the live site is asked
# to load it and purge its cached pages (/api/live-data?purge=1). Never deploys: vercel.json builds no branch but main.
# Run from the repository root, after the import has written data/ (and after the data commit, so main has the same data).
set -euo pipefail
SITE="${SITE_URL:-https://lorcanacompare.com}"
RAW="https://raw.githubusercontent.com/${GITHUB_REPOSITORY:-Specifxx/LorcanaCompare}/live-data"
DIRS=(data/public data/store-lows)
[ -f data/public/meta.json ] || { echo "[live-data] no data/public/meta.json: nothing to publish."; exit 0; }
GEN="$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).updatedAt)' data/public/meta.json)"
STAMP="$(date -u -d "$GEN" +%Y%m%dT%H%M%SZ)-$(openssl rand -hex 3)"
OUT="$(mktemp -d)"
mkdir -p "$OUT/snap/$STAMP"
FILES=()
while IFS= read -r f; do
  rel="${f#data/}"
  mkdir -p "$OUT/snap/$STAMP/$(dirname "$rel")"
  gzip -9 -n -c "$f" > "$OUT/snap/$STAMP/$rel.gz"
  FILES+=("$rel")
done < <(find "${DIRS[@]}" -type f -name '*.json' | sort)
node -e '
  const [gen, stamp, ...files] = process.argv.slice(1);
  process.stdout.write(JSON.stringify({ v: 1, generatedAt: gen, stamp, files }, null, 1) + "\n");
' "$GEN" "$STAMP" "${FILES[@]}" > "$OUT/manifest.json"
# The file list inside the snapshot's own folder: the purge names the stamp, so the site reads this path rather than the manifest,
# which GitHub's raw CDN can serve stale for up to five minutes.
node -e 'process.stdout.write(JSON.stringify(process.argv.slice(1)) + "\n")' "${FILES[@]}" > "$OUT/snap/$STAMP/files.json"
echo "[live-data] $GEN as $STAMP: ${#FILES[@]} files, $(du -sh "$OUT" | cut -f1)"

REMOTE="$(git remote get-url origin)"
(
  cd "$OUT"
  git init -q -b live-data
  git config user.name "lorcanacompare-data[bot]"
  git config user.email "lorcanacompare-data@users.noreply.github.com"
  # Vercel reads vercel.json from the pushed branch: without this an orphan data branch gets a preview build that errors (owner, 2026-12-17: no previews).
  printf '%s\n' '{"git":{"deploymentEnabled":false}}' > vercel.json
  git add -A
  git commit -q -m "Live prices $GEN" -m "The running site's price snapshot (src/lib/live-data.ts). Never merged, never deployed."
)
AUTH="$(git config --get http.https://github.com/.extraheader || true)"
for attempt in 1 2 3 4; do
  if git -C "$OUT" ${AUTH:+-c "http.https://github.com/.extraheader=$AUTH"} push -q -f "$REMOTE" live-data:live-data; then
    echo "[live-data] pushed on attempt $attempt."
    break
  fi
  [ "$attempt" = 4 ] && { echo "[live-data] push failed." >&2; exit 1; }
  sleep $((attempt * 5))
done

PUSHED=$(date +%s)
# GitHub's raw CDN holds a path up to five minutes: wait for the new manifest, then seven minutes after the push every instance
# serves it. Only then purge, so no purged page re-renders from the old one.
for i in $(seq 1 30); do
  if curl -fsS "$RAW/manifest.json?t=$(date +%s%N)" | grep -q "\"$STAMP\""; then break; fi
  sleep 20
done
WAIT=$(( PUSHED + 420 - $(date +%s) ))
[ "$WAIT" -gt 0 ] && sleep "$WAIT"
if [ "${LIVE_DATA_PURGE:-1}" = "1" ]; then
  URL="$SITE/api/live-data?purge=1&gen=$(node -e 'console.log(encodeURIComponent(process.argv[1]))' "$GEN")&stamp=$STAMP"
  for attempt in 1 2 3; do
    ANSWER="$(curl -sSL -m 90 -w ' [HTTP %{http_code}]' "$URL" 2>&1 || true)"
    echo "[live-data] site says: $ANSWER"
    # "built with": the release that came with this import is live already, so no page of it is stale.
    case "$ANSWER" in *"purged prices for $GEN"*|*"already purged for $GEN"*|*"built with $GEN"*) exit 0 ;; esac
    sleep 60
  done
  echo "::warning::The live site did not confirm the purge for $GEN; pages refresh within a day or with the next release."
fi
