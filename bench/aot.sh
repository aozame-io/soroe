#!/usr/bin/env bash
# Does Bun's ahead-of-time compilation make the soroe CLI faster?
#   bash aot.sh              sample + mantine
#   bash aot.sh mantine      only some fixtures
#   RUNS=30 DEV_RUNS=5 bash aot.sh
# Builds the CLI as: plain source, bundled JS, bun build --compile (+ --bytecode), bun compile (--aot, + --trim)
# and times --help / index / build / dev (start -> first story, HMR) with each. Writes results/AOT.md.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=/dev/null
source "$HERE/versions.env"
export WORK=${WORK:-${TMPDIR:-/tmp}/wc-bench-work}
RUNS=${RUNS:-15}
DEV_RUNS=${DEV_RUNS:-3}
RESULTS=${RESULTS:-$HERE/results}
FIXTURES=("$@")
[ ${#FIXTURES[@]} -gt 0 ] || FIXTURES=(sample mantine)
[ "$(bun --version)" = "$BUN_VERSION" ] || {
  echo "bun $BUN_VERSION required" >&2; exit 1
}
export NODE_PATH=${NODE_PATH:-$(npm root -g)}

bash "$HERE/lib/setup.sh"
mkdir -p "$RESULTS"
export WC_REF MANTINE_REF
bash "$HERE/lib/env.sh" "$RESULTS/aot-env.json"
for fx in "${FIXTURES[@]}"; do
  dir="$WORK/fixtures/$fx"
  vd="$WORK/aot/$fx"
  echo "▶ aot variants: $fx"
  bun "$HERE/lib/aot/variants.ts" "$dir/node_modules/soroe" "$vd" | tee "$RESULTS/$fx.aot-variants.txt"
  echo "▶ aot measure: $fx"
  bun "$HERE/lib/aot/bench-aot.ts" "$dir" "$vd" "$RUNS" "$RESULTS/$fx.aot.json"
  for form in src npm-shim bundle compile compile-bytecode aot aot-trim; do
    case $form in
    src) cmd='["bun","node_modules/soroe/src/cli.ts"]' ;;
    npm-shim) cmd='["node","node_modules/soroe/bin/cli.js"]' ;;
    bundle) cmd="[\"bun\",\"$vd/bundle/cli.js\"]" ;;
    *) cmd="[\"$vd/$form/soroe\"]" ;;
    esac
    WC_CMD=$cmd node "$HERE/lib/bench-dev.cjs" "$dir" wc "$DEV_RUNS" "$RESULTS/$fx.aot-dev-$form.json" | sed "s/wc:/$form:/" ||
      echo "{\"error\":\"dev failed\"}" >"$RESULTS/$fx.aot-dev-$form.json"
  done
done
bun "$HERE/lib/aot/report.ts" "$RESULTS" "$RESULTS/AOT.md" "${FIXTURES[@]}"
