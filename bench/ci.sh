#!/usr/bin/env bash
# What a user's CI pays for soroe: install (npm / pnpm / bun, cold and warm cache) + build + test.
#   bash ci.sh                       pack this checkout and measure (WC_REF=<commit>: that commit)
#   WC_DIR=~/soroe bash ci.sh  pack a local checkout instead (compare branches)
#   RUNS=5 PMS="npm bun" bash ci.sh
# Output: $RESULTS/ci.json + $RESULTS/CI.md (default results/ci-<label>/).
# Needs bun (BUN_VERSION), node >= 22, network to the npm registry, and Chrome for the test step
# (BUN_CHROME_PATH or auto-detected).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=/dev/null
source "$HERE/versions.env"
export WORK=${WORK:-${TMPDIR:-/tmp}/wc-bench-ci}
export RUNS=${RUNS:-3}
export PMS=${PMS:-npm pnpm bun}
[ "$(bun --version)" = "$BUN_VERSION" ] || {
  echo "bun $BUN_VERSION required (found $(bun --version))" >&2; exit 1
}
mkdir -p "$WORK"

# shellcheck source=/dev/null
source "$HERE/lib/soroe.sh"
WC_DIR=$(soroe_checkout "$WORK/soroe")
LABEL=${LABEL:-$(git -C "$WC_DIR" rev-parse --short HEAD)$(git -C "$WC_DIR" diff --quiet || echo -dirty)}
export RESULTS=${RESULTS:-$HERE/results/ci-$LABEL}
mkdir -p "$RESULTS"
rm -f "$WORK"/soroe-soroe-*.tgz
(cd "$WC_DIR" && npm pack --ignore-scripts --silent --pack-destination "$WORK" >/dev/null)
TARBALL=$(ls "$WORK"/soroe-soroe-*.tgz)
export TARBALL WC_DIR LABEL
bun "$HERE/lib/bench-ci.ts"
