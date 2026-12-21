#!/usr/bin/env bash
# Render + play comparison, every story, soroe vs Storybook static builds.
# usage: bash cmp-all.sh name:wcdir:sbdir ...   (env: PAR=3 parallel pages, PORT_BASE=6321, ONLY=<regex>)
# Needs playwright (pre-installed: /opt/node-tools) and pixelmatch@5 + pngjs@7 in $WORK/tools.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-/tmp/wc-oss-work}
RES=${RES:-$HERE/results/latest}
export NODE_PATH=$WORK/tools/node_modules:/opt/node-tools/node_modules
mkdir -p "$RES"
for spec in "$@"; do
  IFS=: read -r name wc sb <<<"$spec"
  rm -rf "${RES:?}/$name"
  node "$HERE/compare.cjs" "$wc" "$sb" "$RES/$name" >"$RES/$name.log" 2>&1
  echo "$name: $(grep -m1 '^{' "$RES/$name.log")"
done
