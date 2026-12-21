#!/usr/bin/env bash
# Build time without / with a cache of the bundler plugins' output (prof.ts), interleaved.
# usage: [ROUNDS=3] bash run.sh name=<project dir> ...   -> $RES/cache.tsv
#   e.g. bash run.sh ark-vue=/tmp/wc-oss-work/ark/packages/vue mantine=/tmp/wc-bench-work/fixtures/mantine
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
WC_DIR=${WC_DIR:-$(cd "$HERE/../.." && pwd)} # default: this checkout
WORK=${WORK:-/tmp/soroe-cache-bench}
RES=${RES:-$HERE/results/latest}
ROUNDS=${ROUNDS:-3}
mkdir -p "$WORK" "$RES"
OUT=$RES/cache.tsv
[ -f "$OUT" ] || printf 'project\tmode\ttotal_ms\tpreview_bun_build_ms\tplugin_loads\n' >"$OUT"
run() { # name dir mode cacheDir
  local d=$2 log tot bb loads
  rm -rf "$d/node_modules/.cache" "$WORK/out"
  log=$(cd "$d" && PCACHE=$4 NODE_ENV=production bun "$HERE/prof.ts" "$WC_DIR" build -o "$WORK/out" 2>&1)
  tot=$(echo "$log" | sed -n 's/^PROF total \([0-9]*\) ms/\1/p')
  bb=$(echo "$log" | grep 'Bun.build static' | awk '{print $2}')
  loads=$(echo "$log" | grep -E 'x[0-9]+  (hit|miss)$' | awk '{print $5":"$4}' | tr '\n' ' ')
  grep -q 'built' <<<"$log" || {
    echo "$log" | tail -5 >&2
    tot=fail
  }
  printf '%s\t%s\t%s\t%s\t%s\n' "$1" "$3" "$tot" "$bb" "$loads" | tee -a "$OUT"
}
for spec in "$@"; do
  name=${spec%%=*} dir=${spec#*=} pc=$WORK/cache-${spec%%=*}
  rm -rf "$pc"
  run "$name" "$dir" populate "$pc" >/dev/null
  for _ in $(seq 1 "$ROUNDS"); do
    run "$name" "$dir" nocache ""
    run "$name" "$dir" cached "$pc"
  done
  # what a CI cache would have to save and restore
  t=$(date +%s.%N)
  tar -C "$WORK" -czf "$WORK/cache.tgz" "cache-$name"
  t1=$(date +%s.%N)
  rm -rf "$WORK/x" && mkdir "$WORK/x" && tar -C "$WORK/x" -xzf "$WORK/cache.tgz"
  t2=$(date +%s.%N)
  printf '%s\tcache-size\t%sKB files=%s tgz=%sKB pack=%.2fs unpack=%.2fs\n' "$name" "$(du -sk "$pc" | cut -f1)" \
    "$(find "$pc" -type f | wc -l)" "$(du -k "$WORK/cache.tgz" | cut -f1)" "$(echo "$t1-$t" | bc)" "$(echo "$t2-$t1" | bc)" | tee -a "$OUT"
done
