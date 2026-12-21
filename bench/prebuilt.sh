#!/usr/bin/env bash
# Running on Bun: does shipping soroe as prebuilt JS (dist/*.js, transpiled per file)
# beat shipping the .ts sources? Same commit, two packages; only the file format differs.
#   WC_DIR=~/soroe bash prebuilt.sh         both parts
#   PARTS=ci bash prebuilt.sh                      only install + --version + build in a user project (ci.sh)
#   PARTS=fixtures bash prebuilt.sh sample         only --help / index / build / dev on bench fixtures
# Output: results/PREBUILT.md (+ results/ci-ts, results/ci-js, results/*.prebuilt*.json)
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=/dev/null
source "$HERE/versions.env"
WC_DIR=${WC_DIR:-$(cd "$HERE/.." && pwd)} # default: this checkout
WORK=${WORK:-${TMPDIR:-/tmp}/wc-bench-work}
RUNS=${RUNS:-15}
DEV_RUNS=${DEV_RUNS:-3}
PARTS=${PARTS:-ci fixtures}
RESULTS=${RESULTS:-$HERE/results}
FIXTURES=("$@")
[ ${#FIXTURES[@]} -gt 0 ] || FIXTURES=(sample mantine)
[ "$(bun --version)" = "$BUN_VERSION" ] || {
  echo "bun $BUN_VERSION required" >&2; exit 1
}
mkdir -p "$RESULTS" "$WORK"
JS="$WORK/prebuilt/soroe-js"
bun "$HERE/lib/prebuilt/make.ts" "$WC_DIR" "$JS"

if [[ " $PARTS " == *" ci "* ]]; then
  WORK="$WORK/ci-ts" RESULTS="$RESULTS/ci-ts" LABEL=ts WC_DIR="$WC_DIR" bash "$HERE/ci.sh"
  WORK="$WORK/ci-js" RESULTS="$RESULTS/ci-js" LABEL=js WC_DIR="$JS" bash "$HERE/ci.sh"
fi

if [[ " $PARTS " == *" fixtures "* ]]; then
  export NODE_PATH=${NODE_PATH:-$(npm root -g)}
  # setup.sh runs bun install in a soroe clone; its git hook installer calls mise on the clone's mise.toml
  export MISE_TRUSTED_CONFIG_PATHS=$WORK
  WORK=$WORK bash "$HERE/lib/setup.sh"
  for fx in "${FIXTURES[@]}"; do
    dir="$WORK/fixtures/$fx"
    for form in ts js; do
      # soroe copied into the fixture (no symlink), its dependencies shared by both forms
      wc="$dir/node_modules/soroe"
      rm -rf "$wc" && mkdir -p "$wc"
      if [ $form = ts ]; then cp -R "$WC_DIR/src" "$WC_DIR/bin" "$WC_DIR/package.json" "$wc/"; else cp -R "$JS/." "$wc/"; fi
      ln -s "$WC_DIR/node_modules" "$wc/node_modules"
      entry=$([ $form = ts ] && echo src/cli.ts || echo dist/cli.js)
      echo "▶ $fx ($form)"
      bun "$HERE/lib/prebuilt/bench-cli.ts" "$dir" "node_modules/soroe/$entry" "$RUNS" "$RESULTS/$fx.prebuilt-$form.json"
      WC_CMD="[\"bun\",\"node_modules/soroe/$entry\"]" node "$HERE/lib/bench-dev.cjs" "$dir" wc "$DEV_RUNS" "$RESULTS/$fx.prebuilt-dev-$form.json" | sed "s/wc:/$form:/"
    done
  done
fi
bun "$HERE/lib/prebuilt/report.ts" "$RESULTS" "$RESULTS/PREBUILT.md" "${FIXTURES[@]}"
