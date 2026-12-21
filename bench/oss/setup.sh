#!/usr/bin/env bash
# Clone the 4 OSS repos at pinned commits, patch, install, drop in the soroe configs and link
# soroe (WC_DIR, a checkout with `mise install` done). Also builds each Storybook once (SB_OUT).
# usage: [WC_DIR=<checkout>] bash setup.sh [ark|rac|radix|swc ...]
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-/tmp/wc-oss-work}
WC_DIR=${WC_DIR:-$(cd "$HERE/../.." && pwd)} # default: this checkout (with mise install done)
SB_OUT=$WORK/out
mkdir -p "$WORK" "$SB_OUT"
cd "$WORK"

# shellcheck disable=SC2329
clone() { # dir url sha [sparse paths...]
  local dir=$1 url=$2 sha=$3; shift 3
  if [ ! -d "$dir" ]; then
    git clone --filter=blob:none --no-checkout "$url" "$dir"
    if [ $# -gt 0 ]; then git -C "$dir" sparse-checkout set "$@"; fi
  fi
  git -C "$dir" fetch -q origin "$sha" && git -C "$dir" checkout -q --force "$sha"
}
overlay() {
  cp -R "$HERE/overlays/$1/." "$2/"
  sed -i "s|@@WORK@@|$WORK|g" "$2"/bunfig.toml 2>/dev/null || true
}
# shellcheck source=/dev/null
source "$HERE/../lib/soroe.sh"
link_wc() { # node_modules/soroe + @soroe/* -> WC_DIR. The a11y addon is copied, so it gets the
  # project's own axe-core when its range allows, like a real install would.
  link_soroe "$1" "$WC_DIR"
  rm -f "$1/node_modules/@soroe/addon-a11y"
  cp -R "$WC_DIR/packages/addon-a11y" "$1/node_modules/@soroe/addon-a11y"
  (cd "$1" && bun -e "Bun.resolveSync('axe-core', process.cwd() + '/node_modules/@soroe/addon-a11y')" 2>/dev/null) ||
    {
      mkdir -p "$1/node_modules/@soroe/addon-a11y/node_modules"
      ln -sfn "$WC_DIR/node_modules/axe-core" "$1/node_modules/@soroe/addon-a11y/node_modules/axe-core"
    }
}

# test tools (pixel diff) + bun-plugin-tailwind for the Tailwind starter
mkdir -p tools wcdeps
[ -d tools/node_modules/pixelmatch ] || (cd tools && npm i -s pixelmatch@5 pngjs@7)
cp "$HERE/wcdeps.package.json" wcdeps/package.json
cp "$HERE/wcdeps.bun.lock" wcdeps/bun.lock
(cd wcdeps && bun install --frozen-lockfile)

ALL=("$@")
has() { [ ${#ALL[@]} -eq 0 ] || [[ " ${ALL[*]} " == *" $1 "* ]]; }

if has ark; then # Storybook 11.0.3 (React, Vue, Svelte)
  clone ark https://github.com/chakra-ui/ark ac93b5962b303a437766f231c315b064913d5af7
  git -C ark apply "$HERE/patches/ark.patch" # Linux: a CSS module import with the wrong case
  (cd ark && bun install --frozen-lockfile)
  for fw in react vue svelte; do
    overlay "ark-$fw" "ark/packages/$fw"
    link_wc "ark/packages/$fw"
    (cd "ark/packages/$fw" && bunx storybook build -o "$SB_OUT/ark-$fw-sb")
  done
fi
if has rac; then # React Aria Components starters, Storybook 9 (Vite + webpack)
  clone rs https://github.com/adobe/react-spectrum 8681744bb18261b58bbbd6293594f33b4084ff39 starters/tailwind starters/docs .yarn
  git -C rs apply "$HERE/patches/rac.patch" # lock's react-aria-components 1.14 lacks subpath exports: SB fails too
  for s in tailwind docs; do
    (cd "rs/starters/$s" && yarn install --no-immutable && yarn build-storybook -o "$SB_OUT/rac-${s/tailwind/tw}-sb")
  done
  overlay rac-tw rs/starters/tailwind
  link_wc rs/starters/tailwind
  overlay rac-docs rs/starters/docs
  link_wc rs/starters/docs
fi
if has radix; then # Radix Primitives, Storybook 9 (Vite)
  clone radix https://github.com/radix-ui/primitives 72b4895e768dd6d54ba7e737413b0e48baad43a3
  git -C radix apply "$HERE/patches/radix.patch" # a stray `,` line Bun's CSS parser rejects
  (cd radix && pnpm install --frozen-lockfile)
  overlay radix radix/apps/storybook
  link_wc radix/apps/storybook
  (cd radix/apps/storybook && pnpm exec storybook build -o "$SB_OUT/radix-sb")
fi
if has swc; then # Spectrum Web Components gen2 (Lit), Storybook 11 (patched by the project)
  clone swc https://github.com/adobe/spectrum-web-components 60b3c22158f815825bfcf17b039b6bae8fc22b47
  (cd swc && CHROMEDRIVER_SKIP_DOWNLOAD=true yarn install) # chromedriver host is not always reachable
  (cd swc/gen2/packages/swc && yarn generate:contributor-docs && yarn analyze &&
    NODE_ENV=production yarn exec storybook build -o "$SB_OUT/swc-sb")
  overlay swc swc/gen2/packages/swc
  link_wc swc/gen2/packages/swc
fi
echo "ok: $WORK"
