#!/usr/bin/env bash
# Dev server of each project, soroe vs its own Storybook: start -> first story painted, then
# save-to-screen time of a component edit (HMR), with ../lib/bench-dev.cjs. The story and the edit
# are in dev/<name>.json. Storybook starts cold (its Vite cache removed), like soroe.
# usage: [RUNS=3] [SB_RUNS=1] [ONLY=wc|sb] bash dev-all.sh [name...]  -> results/latest/dev-<name>-<tool>.json
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-/tmp/wc-oss-work}
WC_DIR=${WC_DIR:-$(cd "$here/../.." && pwd)}
RES=${RES:-$here/results/latest}
mkdir -p "$RES"
declare -A DIRS=(["ark-react"]=ark/packages/react ["ark-vue"]=ark/packages/vue ["ark-svelte"]=ark/packages/svelte
  ["rac-tw"]=rs/starters/tailwind ["rac-docs"]=rs/starters/docs ["radix"]=radix/apps/storybook ["swc"]=swc/gen2/packages/swc)
export WC_CMD="[\"bun\", \"$WC_DIR/src/cli.ts\"]"
names=("$@")
[ ${#names[@]} -gt 0 ] || names=(ark-react ark-vue ark-svelte rac-tw rac-docs radix swc)
bench=''
trap 'rm -f "$bench"' EXIT
for n in "${names[@]}"; do
  dir="$WORK/${DIRS[$n]}"
  bench="$dir/bench.json"
  cp "$here/dev/$n.json" "$bench"
  [ "${ONLY:-wc}" = sb ] || node "$WC_DIR/bench/lib/bench-dev.cjs" "$dir" wc "${RUNS:-3}" "$RES/dev-$n-wc.json"
  [ "${ONLY:-sb}" = wc ] || node "$WC_DIR/bench/lib/bench-dev.cjs" "$dir" sb "${SB_RUNS:-1}" "$RES/dev-$n-sb.json"
  rm -f "$bench"
done
