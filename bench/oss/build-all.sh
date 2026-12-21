#!/usr/bin/env bash
# soroe static build of every project into $WORK/wc/<name> (after setup.sh).
set -euo pipefail
WORK=${WORK:-/tmp/wc-oss-work}
WC_DIR=${WC_DIR:-$(cd "$(dirname "$0")/../.." && pwd)} # default: this checkout
declare -A DIRS=(["ark-react"]=ark/packages/react ["ark-vue"]=ark/packages/vue ["ark-svelte"]=ark/packages/svelte
  ["rac-tw"]=rs/starters/tailwind ["rac-docs"]=rs/starters/docs ["radix"]=radix/apps/storybook ["swc"]=swc/gen2/packages/swc)
for name in "${@:-${!DIRS[@]}}"; do
  (cd "$WORK/${DIRS[$name]}" && NODE_ENV=production bun "$WC_DIR/src/cli.ts" build -o "$WORK/wc/$name")
done
