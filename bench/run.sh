#!/usr/bin/env bash
# One command: prepare everything at the pinned versions, measure, write results/RESULTS.md.
#   ./run.sh                 all fixtures (sample, sample-300, mantine)
#   ./run.sh mantine         only some fixtures
#   RUNS=7 DEV_RUNS=3 ./run.sh
# Needs: git, bun (BUN_VERSION in versions.env), node >= 22, and Playwright's chromium
# (npm i -g playwright@<PLAYWRIGHT_VERSION> && npx playwright install chromium).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=/dev/null
source "$HERE/versions.env"
export WORK=${WORK:-${TMPDIR:-/tmp}/wc-bench-work}
RUNS=${RUNS:-5}
DEV_RUNS=${DEV_RUNS:-3}
RESULTS=${RESULTS:-$HERE/results}
FIXTURES=("$@")
[ ${#FIXTURES[@]} -gt 0 ] || FIXTURES=(sample sample-300 mantine)

[ "$(bun --version)" = "$BUN_VERSION" ] || {
  echo "bun $BUN_VERSION required (found $(bun --version))" >&2; exit 1
}
export NODE_PATH=${NODE_PATH:-$(npm root -g)}
node -e "require('playwright')" 2>/dev/null || {
  echo "playwright not found: npm i -g playwright@$PLAYWRIGHT_VERSION && npx playwright install chromium" >&2; exit 1
}

bash "$HERE/lib/setup.sh"
mkdir -p "$RESULTS"
export WC_REF MANTINE_REF
bash "$HERE/lib/env.sh" "$RESULTS/env.json"

for fx in "${FIXTURES[@]}"; do
  dir="$WORK/fixtures/$fx"
  echo "▶ measure: $fx"
  bun "$HERE/lib/bench-build.ts" "$dir" "$RUNS" "$RESULTS/$fx.build.json"
  bun -e "const j=await Bun.file('$dir/catalog-static/index.json').json(); const e=Object.values(j.entries??j).filter(x=>x.type==='story'); console.log(JSON.stringify({stories:e.length, files:new Set(e.map(x=>x.importPath)).size}))" >"$RESULTS/$fx.index.json"
  node "$HERE/lib/bench-load.cjs" "$dir" "$RESULTS/$fx.load.json"
  node "$HERE/lib/bench-dev.cjs" "$dir" wc "$DEV_RUNS" "$RESULTS/$fx.dev-wc.json"
  node "$HERE/lib/bench-dev.cjs" "$dir" sb "$DEV_RUNS" "$RESULTS/$fx.dev-sb.json"
  if [ "$fx" = mantine ]; then
    node "$HERE/lib/render-check.cjs" "$dir" "${RENDER_STEP:-10}" "$RESULTS/mantine.render-check.json"
  fi
done
cp "$WORK/fixtures/mantine/excluded.json" "$RESULTS/mantine.excluded.json" 2>/dev/null || true
bun "$HERE/lib/report.ts" "$RESULTS" "$RESULTS/RESULTS.md"
