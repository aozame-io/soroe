#!/usr/bin/env bash
# Install cost of shipping satteri as an optional dependency, for a project with no MDX.
#   BASE=<checkout without it> HEAD=<checkout with it> RUNS=5 bash mdx-install.sh
# Packs both checkouts, then installs each tarball into an empty project with an empty package
# cache, interleaved (base, head, base, ...), per package manager. Prints medians (ms) and
# node_modules size. Needs bun, node/npm, pnpm (via npx), network to the npm registry.
set -euo pipefail
RUNS=${RUNS:-5}
PMS=${PMS:-npm pnpm bun}
WORK=${WORK:-${TMPDIR:-/tmp}/wc-bench-mdx-install}
rm -rf "$WORK" && mkdir -p "$WORK"
for side in BASE HEAD; do
  dir=${!side}
  (cd "$dir" && npm pack --ignore-scripts --silent --pack-destination "$WORK" >/dev/null)
  mv "$WORK"/soroe-soroe-*.tgz "$WORK/$side.tgz"
done
median() { sort -n | awk '{a[NR]=$1} END {print a[int((NR+1)/2)]}'; }
for pm in $PMS; do
  for side in BASE HEAD; do : >"$WORK/$pm-$side.times"; done
  for i in $(seq "$RUNS"); do
    for side in BASE HEAD; do
      p="$WORK/p-$pm-$side-$i" c="$WORK/c-$pm-$side-$i"
      mkdir -p "$p" "$c" && echo '{"name":"x","private":true}' >"$p/package.json"
      s=$(date +%s%N)
      case $pm in
      npm) (cd "$p" && npm install --cache "$c" --no-audit --no-fund "$WORK/$side.tgz" >/dev/null 2>&1) ;;
      pnpm) (cd "$p" && npx --yes pnpm@10 add --store-dir "$c" "$WORK/$side.tgz" >/dev/null 2>&1) ;;
      bun) (cd "$p" && BUN_INSTALL_CACHE_DIR="$c" bun add "$WORK/$side.tgz" >/dev/null 2>&1) ;;
      esac
      e=$(date +%s%N)
      echo $(((e - s) / 1000000)) >>"$WORK/$pm-$side.times"
      du -sk "$p/node_modules" | cut -f1 >"$WORK/$pm-$side.size"
      rm -rf "$c"
    done
  done
  b=$(median <"$WORK/$pm-BASE.times") h=$(median <"$WORK/$pm-HEAD.times")
  echo "$pm: without satteri ${b} ms ($(($(cat "$WORK/$pm-BASE.size") / 1024)) MB) | with ${h} ms ($(($(cat "$WORK/$pm-HEAD.size") / 1024)) MB) | +$((h - b)) ms"
done
