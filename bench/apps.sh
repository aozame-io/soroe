#!/usr/bin/env bash
# Real-world app catalogs in every framework soroe renders, checked and timed against Storybook.
#   bash apps.sh                         all frameworks (react preact vue svelte lit html hono)
#   bash apps.sh vue svelte              some of them
#   WC_DIR=~/soroe bash apps.sh    measure a local checkout instead of WC_REF
#   SCALE=20 RUNS=5 DEV_RUNS=3 bash apps.sh
#   ONLY=dev bash apps.sh                only some steps (build verify load dev install), into the same results
# Each framework has the same "shop admin" catalog (fixtures/apps/<fw>: 10 components, 45 stories,
# play functions, msw, decorators) and a big copy of it (<fw>-x$SCALE: the components $SCALE more times).
# Output: $RESULTS/*.json + $RESULTS/APPS.md (default results/apps-<label>/).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=/dev/null
source "$HERE/versions.env"
export WORK=${WORK:-${TMPDIR:-/tmp}/wc-bench-work}
RUNS=${RUNS:-5}
DEV_RUNS=${DEV_RUNS:-3}
SCALE=${SCALE:-20}
FWS=("$@")
ONLY=${ONLY:-build verify load dev install}
step() { [[ " $ONLY " == *" $1 "* ]]; }
[ ${#FWS[@]} -gt 0 ] || FWS=(react preact vue svelte lit html hono)

[ "$(bun --version)" = "$BUN_VERSION" ] || {
  echo "bun $BUN_VERSION required (found $(bun --version))" >&2; exit 1
}
export NODE_PATH=${NODE_PATH:-$(npm root -g)}
node -e "require('playwright')" 2>/dev/null || {
  echo "playwright not found: npm i -g playwright@$PLAYWRIGHT_VERSION && npx playwright install chromium" >&2; exit 1
}
mkdir -p "$WORK/fixtures/apps"

# soroe under test -> $WORK/soroe (the fixtures depend on file:../../../soroe)
# shellcheck source=/dev/null
source "$HERE/lib/soroe.sh"
soroe_checkout "$WORK/soroe" >/dev/null
(cd "$WORK/soroe" && bun install --frozen-lockfile >/dev/null)
LABEL=${LABEL:-$(git -C "$WORK/soroe" rev-parse --short HEAD)$(git -C "$WORK/soroe" diff --quiet || echo -dirty)}
RESULTS=${RESULTS:-$HERE/results/apps-$LABEL}
mkdir -p "$RESULTS"
cat >"$RESULTS/env.json" <<JSON
{ "date": "$(date -u +%FT%TZ)", "cpu": "$(grep -m1 'model name' /proc/cpuinfo 2>/dev/null | cut -d: -f2 | xargs || sysctl -n machdep.cpu.brand_string)",
  "cores": $(getconf _NPROCESSORS_ONLN), "os": "$(uname -sr)", "bun": "$(bun --version)", "node": "$(node --version)", "wc": "$LABEL" }
JSON
rm -f "$WORK"/soroe-soroe-*.tgz
(cd "$WORK/soroe" && npm pack --ignore-scripts --silent --pack-destination "$WORK" >/dev/null)
TARBALL=$(ls "$WORK"/soroe-soroe-*.tgz)

for fw in "${FWS[@]}"; do
  tools="wc sb"
  [ "$fw" = hono ] && tools="wc" # Storybook has no hono/jsx renderer
  export TOOLS=$tools
  echo "▶ $fw (tools: $tools)"
  bash "$HERE/lib/setup-app.sh" "$HERE" "$WORK" "$fw"
  big="$fw-x$SCALE"
  rm -rf "$WORK/fixtures/apps/$big" && cp -al "$WORK/fixtures/apps/$fw" "$WORK/fixtures/apps/$big"
  rm -rf "$WORK/fixtures/apps/$big/src" "$WORK/fixtures/apps/$big/node_modules/.cache" "$WORK/fixtures/apps/$big/node_modules/.vite" "$WORK/fixtures/apps/$big/catalog-static" "$WORK/fixtures/apps/$big/sb-static"
  cp -R "$WORK/fixtures/apps/$fw/src" "$WORK/fixtures/apps/$big/src"
  bun "$HERE/lib/scale-apps.ts" "$WORK/fixtures/apps/$big" "$SCALE"
  for fx in "$fw" "$big"; do
    dir="$WORK/fixtures/apps/$fx"
    echo "  · $fx"
    if step build; then bun "$HERE/lib/bench-build.ts" "$dir" "$RUNS" "$RESULTS/$fx.build.json"; fi
    if step build || step load || step verify; then [ -f "$dir/catalog-static/index.json" ] || bun "$HERE/lib/bench-build.ts" "$dir" 1 /dev/null; fi
    if step build; then bun -e "const j=await Bun.file('$dir/catalog-static/index.json').json(); const e=Object.values(j.entries); console.log(JSON.stringify({stories:e.filter(x=>x.type==='story').length, docs:e.filter(x=>x.type==='docs').length, files:new Set(e.map(x=>x.importPath)).size}))" >"$RESULTS/$fx.index.json"; fi
    # shellcheck disable=SC2086 # tools is a word list
    if step verify && [ "$fx" = "$fw" ]; then node "$HERE/lib/verify.cjs" "$dir" "$RESULTS/$fx.verify.json" $tools; fi
    if step load; then node "$HERE/lib/bench-load.cjs" "$dir" "$RESULTS/$fx.load.json"; fi
    if step dev; then for t in $tools; do node "$HERE/lib/bench-dev.cjs" "$dir" "$t" "$DEV_RUNS" "$RESULTS/$fx.dev-$t.json"; done; fi
  done
  if step install; then bun "$HERE/lib/bench-install.ts" "$WORK/fixtures/apps/$fw" "$TARBALL" "$RESULTS/$fw.install.json"; fi
done
bun "$HERE/lib/apps-report.ts" "$RESULTS" "$RESULTS/APPS.md" "$SCALE"
