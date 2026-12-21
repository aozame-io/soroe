#!/usr/bin/env bash
# Final comparison with the same features on both sides (user request 2026-12-21): docgen on, autodocs,
# a11y, the same addons; Storybook's component manifests off (match-config.sh). Builds are interleaved cold
# runs (build-ab.ts, VARIANTS wc / sb default / sb_match); dev start and HMR per dev.cjs (Storybook cold
# and with a warm Vite cache).
# usage: APPS=/tmp/audit/work3/fixtures/apps MANTINE=/tmp/wc-bench-work/fixtures/mantine OUT=<dir> bash final.sh
# Each fixture's node_modules/soroe must point at the soroe commit under test.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
B=$(dirname "$HERE")
APPS=${APPS:?}
MANTINE=${MANTINE:?}
OUT=${OUT:?}
RUNS=${RUNS:-5}
mkdir -p "$OUT"
big=$APPS/react-x20
if [ ! -d "$big" ]; then
  cp -al "$APPS/react" "$big"
  (cd "$big" && rm -rf ./src ./node_modules/.cache ./node_modules/.vite ./catalog-static ./sb-static && cp -R "$APPS/react/src" ./src)
  bun "$B/lib/scale-apps.ts" "$big" 20 >/dev/null
fi
for fx in "$APPS/react" "$big" "$MANTINE"; do
  bash "$HERE/match-config.sh" "$fx"
  name=$(basename "$fx")
  VARIANTS="wc sb sb_match" bun "$HERE/build-ab.ts" "$fx" "$RUNS" "$OUT/$name.build.json"
done
for fx in "$APPS/react" "$MANTINE"; do
  name=$(basename "$fx")
  node "$HERE/dev.cjs" "$fx" wc 3 "$OUT/$name.dev-wc.json"
  SB_CONFIG=.storybook-match node "$HERE/dev.cjs" "$fx" sb 3 "$OUT/$name.dev-sb-cold.json"
  SB_CONFIG=.storybook-match SB_WARM=1 node "$HERE/dev.cjs" "$fx" sb 1 /dev/null >/dev/null # fill the Vite cache once
  SB_CONFIG=.storybook-match SB_WARM=1 node "$HERE/dev.cjs" "$fx" sb 3 "$OUT/$name.dev-sb-warm.json"
done
