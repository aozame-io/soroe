#!/usr/bin/env bash
# MDX compile: @mdx-js/mdx (JS, what soroe uses) vs Rust compilers (mdxjs-rs, satteri).
#   bash mdx.sh                       compare on this checkout (WC_REF=<commit>: that commit)
#   WC_DIR=~/soroe bash mdx.sh  use a local checkout for the build/dev part
#   RUNS=7 bash mdx.sh
# Steps: install the compilers (fixtures/mdx, frozen lockfile), build the mdxjs-rs napi addon
# (fixtures/mdx/napi, Cargo.lock pinned), check output parity, time compiles in-process
# (cold/warm, small/huge/200 pages), then time `soroe build` and dev start of the React
# example + 200 MDX pages with each compiler swapped in for '@mdx-js/mdx'.
# Output: $RESULTS/*.json + $RESULTS/MDX.md (default results/mdx-<label>/).
# Needs bun (BUN_VERSION), cargo (stable Rust; only for the mdxjs-rs addon), git, node + Playwright.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=/dev/null
source "$HERE/versions.env"
export WORK=${WORK:-${TMPDIR:-/tmp}/wc-bench-mdx}
export RUNS=${RUNS:-15}
export MDX_DEPS="$WORK/mdx"
[ "$(bun --version)" = "$BUN_VERSION" ] || {
  echo "bun $BUN_VERSION required (found $(bun --version))" >&2; exit 1
}
mkdir -p "$WORK"

# 1. compilers
mkdir -p "$MDX_DEPS"
cp "$HERE/fixtures/mdx/package.json" "$HERE/fixtures/mdx/bun.lock" "$MDX_DEPS/"
(cd "$MDX_DEPS" && bun install --frozen-lockfile --silent)

# 2. mdxjs-rs napi addon (the crate has no npm package of its own)
NAPI="$WORK/napi"
rm -rf "$NAPI" && cp -R "$HERE/fixtures/mdx/napi" "$NAPI"
# swc_common 12.0.1 from crates.io, checked against the checksum crates.io lists, then the one-line fix
SWC_SHA=fd2adffdd9f42af6cfefa16b1aaa8a0984a21854637ef9d89332dd29420d4b23
curl -fsSL -o "$WORK/swc_common.crate" https://crates.io/api/v1/crates/swc_common/12.0.1/download
echo "$SWC_SHA  $WORK/swc_common.crate" | sha256sum -c --quiet -
mkdir -p "$NAPI/patches/swc_common" && tar -xzf "$WORK/swc_common.crate" -C "$NAPI/patches/swc_common" --strip-components=1
sed -i.bak 's/serde::__private as serde/serde::__private230 as serde/' "$NAPI/patches/swc_common/src/private/mod.rs"
printf '\n[patch.crates-io]\nswc_common = { path = "patches/swc_common" }\n' >>"$NAPI/Cargo.toml"
(cd "$NAPI" && cargo build --release --locked -q 2>"$WORK/napi-build.log") || {
  cat "$WORK/napi-build.log" >&2; exit 1
}
for lib in "$NAPI"/target/release/libmdxrs_napi.{so,dylib}; do [ -f "$lib" ] && cp "$lib" "$MDX_DEPS/mdxjs-rs.node"; done

# 3. soroe checkout
# shellcheck source=/dev/null
source "$HERE/lib/soroe.sh"
WC_DIR=$(soroe_checkout "$WORK/soroe")
LABEL=${LABEL:-$(git -C "$WC_DIR" rev-parse --short HEAD)$(git -C "$WC_DIR" diff --quiet || echo -dirty)}
export RESULTS=${RESULTS:-$HERE/results/mdx-$LABEL}
mkdir -p "$RESULTS"
export WC_DIR

bun "$HERE/lib/mdx/parity.ts" >"$RESULTS/parity.json"
for e in js mdxjs-rs satteri rspress-mdx-rs; do
  bun "$HERE/lib/mdx/compile.ts" "$e" >"$RESULTS/compile-$e.json"
  echo "compile $e: $(cat "$RESULTS/compile-$e.json")"
done
bun "$HERE/lib/mdx/build.ts" >"$RESULTS/build.json"
# Playwright: resolved from NODE_PATH (global install, see README) like the other suites.
NODE_PATH=${NODE_PATH:-$(npm root -g)} node "$HERE/lib/mdx/verify.cjs" "$WORK/wc-patched/examples/react-mdx200" js mdxjs-rs satteri >"$RESULTS/verify.json"
bun "$HERE/lib/mdx/report.ts" "$RESULTS" >"$RESULTS/MDX.md"
cat "$RESULTS/MDX.md"
