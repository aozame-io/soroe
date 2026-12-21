#!/usr/bin/env bash
# Audit re-run: interleaved cold builds (wc / sb / sb-lean / sb --test) for each framework at x1 and x20,
# then dev start with Storybook's Vite cache cold vs warm. Fixtures must already be set up by
# lib/setup-app.sh under $WORK (see AUDIT.md). usage: WORK=/tmp/audit/work2 bash run.sh [fw...]
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
B=$(dirname "$HERE")
WORK=${WORK:?}
F=$WORK/fixtures/apps
OUT=${OUT:-$HERE/results}
RUNS=${RUNS:-5}
FWS=("$@")
[ ${#FWS[@]} -gt 0 ] || FWS=(react preact vue svelte lit html)
mkdir -p "$OUT"
for fw in "${FWS[@]}"; do
  big=$fw-x20
  if [ ! -d "$F/$big" ]; then
    cp -al "$F/$fw" "$F/$big"
    (cd "$F/$big" && rm -rf ./src ./node_modules/.cache ./node_modules/.vite ./catalog-static ./sb-static && cp -R "$F/$fw/src" ./src)
    bun "$B/lib/scale-apps.ts" "$F/$big" 20 >/dev/null
  fi
  bash "$HERE/lean-config.sh" "$F/$fw"
  bash "$HERE/lean-config.sh" "$F/$big"
  bun "$HERE/build-ab.ts" "$F/$fw" "$RUNS" "$OUT/$fw.build-ab.json"
  bun "$HERE/build-ab.ts" "$F/$big" "$RUNS" "$OUT/$big.build-ab.json"
done
for fw in ${DEV_FWS:-react vue}; do
  node "$HERE/dev.cjs" "$F/$fw" wc 3 "$OUT/$fw.dev-wc.json"
  node "$HERE/dev.cjs" "$F/$fw" sb 3 "$OUT/$fw.dev-sb-cold.json"
  SB_WARM=1 node "$HERE/dev.cjs" "$F/$fw" sb 1 /dev/null >/dev/null # fill the Vite cache once
  SB_WARM=1 node "$HERE/dev.cjs" "$F/$fw" sb 3 "$OUT/$fw.dev-sb-warm.json"
done
