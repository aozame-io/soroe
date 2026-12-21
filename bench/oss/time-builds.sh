#!/usr/bin/env bash
# Cold static build time, soroe vs the project's own Storybook, interleaved, ROUNDS each.
# Both sides use the project's config as is (docs/autodocs + docgen on, as each configures it).
# usage: WC_DIR=... ROUNDS=3 bash time-builds.sh [name ...]  -> results/latest/builds.tsv
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-/tmp/wc-oss-work}
WC_DIR=${WC_DIR:-$(cd "$(dirname "$0")/../.." && pwd)} # default: this checkout
ROUNDS=${ROUNDS:-3}
RES=${RES:-$HERE/results/latest}
mkdir -p "$RES"
declare -A DIRS=(["ark-react"]=ark/packages/react ["ark-vue"]=ark/packages/vue ["ark-svelte"]=ark/packages/svelte
  ["rac-tw"]=rs/starters/tailwind ["rac-docs"]=rs/starters/docs ["radix"]=radix/apps/storybook ["swc"]=swc/gen2/packages/swc)
declare -A SB=(["ark-react"]="bunx storybook build" ["ark-vue"]="bunx storybook build" ["ark-svelte"]="bunx storybook build"
  ["rac-tw"]="yarn exec storybook build" ["rac-docs"]="yarn exec storybook build" ["radix"]="pnpm exec storybook build"
  ["swc"]="yarn exec storybook build")
now() { date +%s.%N; }
# run <tool> <round> <cmd...>: one timed build; a failed build is recorded as "fail"
run() {
  local tool=$1 r=$2 t secs; shift 2
  t=$(now)
  if "$@" >/tmp/wc-oss-time.log 2>&1; then secs=$(printf '%.2f' "$(echo "$(now) - $t" | bc)"); else secs=fail; fi
  printf '%s\t%s\t%s\t%s\n' "$name1" "$tool" "$r" "$secs" | tee -a "$out"
}
out=$RES/builds.tsv
[ -f "$out" ] || printf 'project\ttool\tround\tseconds\n' >"$out"
for name in "${@:-ark-react ark-vue ark-svelte rac-tw rac-docs radix swc}"; do
  for name1 in $name; do
    dir=$WORK/${DIRS[$name1]}
    for r in $(seq 1 "$ROUNDS"); do
      # cold: no caches on either side
      rm -rf "$dir/node_modules/.cache" "$dir/catalog-static" /tmp/wc-oss-time
      run wc "$r" bash -c "cd '$dir' && NODE_ENV=production bun '$WC_DIR/src/cli.ts' build -o /tmp/wc-oss-time/wc"
      run sb "$r" bash -c "cd '$dir' && NODE_ENV=production ${SB[$name1]} -o /tmp/wc-oss-time/sb"
    done
  done
done
