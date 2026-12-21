#!/usr/bin/env bash
# setup-app.sh <bench-dir> <work> <fw>: the app catalog from the repo's examples/apps/<fw> (+ shared) plus its
# bench files (fixtures/apps/<fw>: package.json + bun.lock with pinned Storybook, .storybook/, bench.json) in
# $work/fixtures/apps/<fw>, installed at the pinned versions
set -euo pipefail
here=$1 work=$2 fw=$3
tpl=$here
examples="$here/../examples/apps"
dir="$work/fixtures/apps/$fw"
rm -rf "$dir" && mkdir -p "$dir"
cp -RL "$examples/$fw/." "$dir/"
cp -RL "$tpl/fixtures/apps/$fw/." "$dir/"
cp -RL "$examples/shared" "$dir/shared"
# examples/apps/<fw> reaches shared/ one folder up (../shared); here it sits inside the app: drop one ../
find "$dir/src" "$dir/.soroe" "$dir/soroe.config.ts" -type f -print0 2>/dev/null |
  xargs -0 sed -i.bak -E "s#(['\"])\.\./((\.\./)*)shared/#\1\2shared/#g"
find "$dir" -name '*.bak' -delete
rm -f "$dir/bun.lock"
if [ -f "$tpl/fixtures/apps/$fw/bun.lock" ]; then
  cp "$tpl/fixtures/apps/$fw/bun.lock" "$dir/"
  (cd "$dir" && bun install --frozen-lockfile >/dev/null)
else
  (cd "$dir" && bun install >/dev/null)
  cp "$dir/bun.lock" "$tpl/fixtures/apps/$fw/bun.lock"
fi
# shellcheck source=/dev/null
source "$here/lib/soroe.sh"
link_soroe "$dir" "$work/soroe"
mkdir -p "$dir/public"
cp "$dir/node_modules/msw/lib/mockServiceWorker.js" "$dir/public/"
