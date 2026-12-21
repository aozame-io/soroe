#!/usr/bin/env bash
# Visual regression tests: soroe's `test --visual` against the Playwright-based ways of doing it
# with Storybook 11, on the same React "shop admin" catalog (fixtures/apps/react: 45 stories, plays, msw).
#
#   WC_DIRS="main=/tmp/wc-main new=$HOME/soroe" bash vrt.sh
#   RUNS=3 TOOLS="wc sb-test-runner playwright vitest lost-pixel" bash vrt.sh
#
# Per tool and run: `create` (no baselines → write all), `compare` (nothing changed → all must pass;
# any failure is a false positive) and `change` (one CSS rule changed → which shots fail).
# Storybook-based tools other than Vitest need a static build first: its time is measured once per
# run (`sb_build`) and reported next to them. soroe's numbers include its own build.
# Output: $RESULTS/vrt.jsonl + $RESULTS/VRT.md (default results/vrt-<date>/).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=/dev/null
source "$HERE/versions.env"
export WORK=${WORK:-${TMPDIR:-/tmp}/wc-bench-work}
RUNS=${RUNS:-3}
TOOLS=${TOOLS:-wc sb-test-runner playwright vitest lost-pixel}
WC_DIRS=${WC_DIRS:?set WC_DIRS="label=/path/to/soroe ..." (checkouts with mise install done)}
RESULTS=${RESULTS:-$HERE/results/vrt-$(date -u +%Y%m%d-%H%M)}
PORT=${PORT:-6411}
export PLAYWRIGHT_BROWSERS_PATH=${PLAYWRIGHT_BROWSERS_PATH:-/opt/pw-browsers}
export BUN_CHROME_PATH=${BUN_CHROME_PATH:-$(find "$PLAYWRIGHT_BROWSERS_PATH" -maxdepth 3 -path '*/chromium-*/chrome-linux64/chrome' 2>/dev/null | sort | head -1)}
export LOST_PIXEL_DISABLE_TELEMETRY=1 STORYBOOK_DISABLE_TELEMETRY=1
unset CI
[ "$(bun --version)" = "$BUN_VERSION" ] || {
  echo "bun $BUN_VERSION required (found $(bun --version))" >&2; exit 1
}
mkdir -p "$RESULTS" "$WORK/fixtures/apps"
OUT="$RESULTS/vrt.jsonl"
: >"$OUT"

now() { date +%s%N; }
record() { # tool phase run seconds failed passed extra-json
  printf '{"tool":"%s","phase":"%s","run":"%s","s":%s,"failed":%s,"shots":%s%s}\n' "$1" "$2" "$3" "$4" "$5" "$6" "${7:-}" >>"$OUT"
}
plain() { sed 's/\x1b\[[0-9;]*m//g' "$1"; }
secs() { echo "scale=3; ($2 - $1) / 1000000000" | bc; }

# One app copy with Storybook, the Playwright-based tools and soroe installed (vrt/package.json + bun.lock).
APP="$WORK/fixtures/apps/vrt-react"
if [ ! -d "$APP/node_modules/@storybook/test-runner" ]; then
  rm -rf "$APP" && mkdir -p "$APP"
  cp -RL "$HERE/fixtures/apps/react/." "$APP/" && cp -RL "$HERE/fixtures/apps/shared" "$APP/shared"
  cp "$HERE/vrt/package.json" "$HERE/vrt/bun.lock" "$APP/"
  (cd "$APP" && bun install --frozen-lockfile >/dev/null)
  mkdir -p "$APP/public" && cp "$APP/node_modules/msw/lib/mockServiceWorker.js" "$APP/public/"
fi
cp "$HERE/vrt/test-runner.ts" "$APP/.storybook/"
cp "$HERE/vrt/playwright.config.ts" "$HERE/vrt/pw-stories.spec.ts" "$HERE/vrt/lostpixel.config.ts" \
  "$HERE/vrt/vitest.config.ts" "$HERE/vrt/vitest.setup.ts" "$APP/"
cp "$APP/shared/theme.css" "$WORK/theme.css.orig"
restore() { cp "$WORK/theme.css.orig" "$APP/shared/theme.css"; }
# The change: danger buttons lose their rounded corners (Button, Modal and LoginForm stories show them).
change() { printf '\n.btn--danger { border-radius: 0; }\n' >>"$APP/shared/theme.css"; }

SB_PID=
sb_build() { # run
  local t0
  t0=$(now)
  (cd "$APP" && rm -rf sb-static && node node_modules/storybook/dist/bin/dispatcher.js build -o sb-static --quiet >/dev/null 2>&1)
  record sb-build build "$1" "$(secs "$t0" "$(now)")" 0 0
}
sb_serve() {
  [ -z "$SB_PID" ] || kill "$SB_PID" 2>/dev/null || true
  bun "$HERE/lib/serve.ts" "$APP/sb-static" "$PORT" >/dev/null 2>&1 &
  SB_PID=$!
  for _ in $(seq 50); do
    curl -sf "http://127.0.0.1:$PORT/index.json" >/dev/null && return
    sleep 0.1
  done
  echo "static server did not start" >&2; exit 1
}
trap '[ -z "$SB_PID" ] || kill "$SB_PID" 2>/dev/null || true; restore' EXIT

# run_tool <tool> <phase> <run>: prints "<failed> <shots>" and records the time.
run_tool() {
  local tool=$1 phase=$2 run=$3 snap="$WORK/vrt-snap/$1" log="$RESULTS/logs/$1.$2.$3.log" t0 t1 failed shots
  mkdir -p "$RESULTS/logs"
  if [ "$phase" = create ]; then
    rm -rf "$snap" "$snap-report"
    # Vitest keeps its baselines next to the stories
    if [ "$tool" = vitest ]; then rm -rf "$APP"/src/*/__screenshots__; fi
  fi
  mkdir -p "$snap"
  t0=$(now)
  case $tool in
  wc-*)
    local dir=${tool#wc-} wcdir
    wcdir=
    for kv in $WC_DIRS; do if [ "${kv%%=*}" = "$dir" ]; then wcdir=${kv#*=}; fi; done
    local extra=()
    if [ -n "${WC_WORKERS:-}" ]; then extra=(--max-workers "$WC_WORKERS"); fi
    if [ "$phase" = create ]; then flag=--update; else flag=--visual; fi
    # the app imports soroe from node_modules: point it at the checkout under test
    rm -rf "$APP/node_modules/soroe" && ln -s "$wcdir" "$APP/node_modules/soroe"
    (cd "$APP" && bun "$wcdir/src/cli.ts" test "$flag" --snapshots "$snap" --report "$snap-report" "${extra[@]}") >"$log" 2>&1 || true
    t1=$(now)
    shots=$(bun -e "const r=await Bun.file('$snap-report/report.json').json(); console.log(r.results.filter(x=>x.status!=='obsolete').length)")
    failed=$(bun -e "const r=await Bun.file('$snap-report/report.json').json(); console.log(r.results.filter(x=>['changed','missing','error'].includes(x.status)).length)")
    ;;
  sb-test-runner)
    if [ "$phase" = create ]; then flag=-u; else flag=--ci; fi
    (cd "$APP" && SNAP_DIR="$snap" node node_modules/.bin/test-storybook --url "http://127.0.0.1:$PORT" --index-json $flag) >"$log" 2>&1 || true
    t1=$(now)
    shots=$(plain "$log" | grep -aE '^Snapshots:' | grep -oE '[0-9]+ total' | grep -oE '[0-9]+' || echo 0)
    failed=$(plain "$log" | grep -aE '^Snapshots:' | grep -oE '[0-9]+ failed' | grep -oE '[0-9]+' || true)
    ;;
  playwright)
    if [ "$phase" = create ]; then flag=--update-snapshots=all; else flag=--update-snapshots=none; fi
    (cd "$APP" && SNAP_DIR="$snap" SB_DIR="$APP/sb-static" SB_URL="http://127.0.0.1:$PORT" node node_modules/.bin/playwright test -c playwright.config.ts $flag) >"$log" 2>&1 || true
    t1=$(now)
    shots=$(plain "$log" | grep -aoE '^ +[0-9]+ (passed|failed|flaky)' | awk '{s+=$1} END {print s+0}')
    failed=$(plain "$log" | grep -aoE '^ +[0-9]+ failed' | grep -oE '[0-9]+' || true)
    ;;
  vitest)
    if [ "$phase" = create ]; then flag=-u; else flag=; fi
    (cd "$APP" && node node_modules/.bin/vitest run $flag) >"$log" 2>&1 || true
    t1=$(now)
    shots=$(plain "$log" | grep -aE '^ +Tests ' | grep -oE '\([0-9]+\)' | tr -d '()' || echo 0)
    failed=$(plain "$log" | grep -aE '^ +Tests ' | grep -oE '[0-9]+ failed' | grep -oE '[0-9]+' || true)
    ;;
  lost-pixel)
    if [ "$phase" = create ]; then flag=update; else flag=; fi
    (cd "$APP" && SNAP_DIR="$snap" SB_DIR="$APP/sb-static" node node_modules/.bin/lost-pixel $flag) >"$log" 2>&1 || true
    t1=$(now)
    shots=$(find "$snap/current" -name '*.png' 2>/dev/null | wc -l)
    failed=$(plain "$log" | grep -aoE 'with [0-9]+ found differences' | grep -oE '[0-9]+' | head -1 || true)
    ;;
  esac
  failed=${failed:-0}
  record "$tool" "$phase" "$run" "$(secs "$t0" "$t1")" "$failed" "${shots:-0}"
  echo "    $tool $phase #$run: $(secs "$t0" "$t1") s, $failed of ${shots:-0} failed"
}

tools=()
for t in $TOOLS; do
  if [ "$t" = wc ]; then for kv in $WC_DIRS; do tools+=("wc-${kv%%=*}"); done; else tools+=("$t"); fi
done
needs_sb() { [[ " $* " == *" sb-test-runner "* || " $* " == *" playwright "* || " $* " == *" lost-pixel "* ]]; }

for run in $(seq "$RUNS"); do
  echo "▶ run $run"
  restore
  if needs_sb "${tools[@]}"; then
    sb_build "$run"
    sb_serve
  fi
  for tool in "${tools[@]}"; do
    run_tool "$tool" create "$run"
    run_tool "$tool" compare "$run"
  done
  change
  if needs_sb "${tools[@]}"; then
    sb_build "$run-change"
    sb_serve
  fi
  for tool in "${tools[@]}"; do run_tool "$tool" change "$run"; done
  restore
done
rm -rf "$APP/node_modules/soroe" && ln -s "$WORK/soroe" "$APP/node_modules/soroe"
pkg() { node -p "require('$APP/node_modules/$1/package.json').version"; }
cat >"$RESULTS/env.json" <<JSON
{ "date": "$(date -u +%FT%TZ)", "cpu": "$(grep -m1 'model name' /proc/cpuinfo | cut -d: -f2 | xargs)", "cores": $(getconf _NPROCESSORS_ONLN),
  "os": "$(uname -sr)", "bun": "$(bun --version)", "node": "$(node --version)", "chrome": "$("$BUN_CHROME_PATH" --version)",
  "wc": "$WC_DIRS", "storybook": "$(pkg storybook)", "testRunner": "$(pkg @storybook/test-runner)", "jestImageSnapshot": "$(pkg jest-image-snapshot)",
  "playwright": "$(pkg @playwright/test)", "vitest": "$(pkg vitest)", "lostPixel": "$(pkg lost-pixel)", "runs": $RUNS, "wcWorkers": "${WC_WORKERS:-default}" }
JSON
bun "$HERE/lib/vrt-report.ts" "$RESULTS"
