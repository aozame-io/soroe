#!/usr/bin/env bash
# Prepares $WORK: soroe at WC_REF, Mantine stories at MANTINE_REF, and three fixtures
# that each run under BOTH tools:
#   sample      soroe's examples/react (15 stories)
#   sample-300  sample + 300 generated copies of Button.stories.tsx (~1,800 stories)
#   mantine     Mantine's own *.story.tsx (core/charts/dates) against the published @mantine/* packages
set -euo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
# shellcheck source=/dev/null
source "$HERE/versions.env"
WORK=${WORK:?}
mkdir -p "$WORK/fixtures"

fetch() { # fetch <repo> <ref> <dir> [sparse paths...]
  local repo=$1 ref=$2 dir=$3; shift 3
  # clone (not init+fetch) so the repo's own object format (sha1 or sha256) is picked up
  [ -d "$dir/.git" ] || git clone -q --filter=blob:none --no-checkout "$repo" "$dir"
  if [ $# -gt 0 ]; then git -C "$dir" sparse-checkout set "$@"; fi
  git -C "$dir" fetch -q --filter=blob:none origin "$ref"
  git -C "$dir" checkout -q --detach FETCH_HEAD
  echo "  $(basename "$dir") @ $(git -C "$dir" rev-parse --short HEAD)"
}

echo "▶ sources"
# shellcheck source=/dev/null
source "$HERE/lib/soroe.sh"
soroe_checkout "$WORK/soroe" >/dev/null
(cd "$WORK/soroe" && bun install --frozen-lockfile >/dev/null)
fetch "$MANTINE_REPO" "refs/tags/$MANTINE_REF" "$WORK/mantine-src" packages/@mantine/core packages/@mantine/charts packages/@mantine/dates

install_fixture() { # install_fixture <template> <dir>
  local tpl="$HERE/fixtures/$1" dir=$2
  if [ -f "$tpl/bun.lock" ]; then
    cp "$tpl/bun.lock" "$dir/"
    (cd "$dir" && bun install --frozen-lockfile >/dev/null)
  else # first run: resolve once and keep the lockfile next to the template
    (cd "$dir" && bun install >/dev/null)
    cp "$dir/bun.lock" "$tpl/bun.lock"
  fi
  link_soroe "$dir"
}

sample() { # sample <dir>
  local dir=$1 ex="$WORK/soroe/examples/react"
  rm -rf "$dir" && mkdir -p "$dir/docs" "$dir/sb-docs"
  cp -R "$HERE/fixtures/sample/." "$dir/"
  rm -f "$dir/bun.lock"
  cp -R "$ex/src" "$ex/.soroe" "$ex/soroe.config.ts" "$dir/"
  # Storybook's preview: the same file, typed with Storybook's Preview
  sed "s#import type { Preview } from '@soroe/soroe';#import type { Preview } from '@storybook/react-vite';#" \
    "$ex/.soroe/preview.tsx" >"$dir/.storybook/preview.tsx"
  # the Markdown docs page -> MDX for Storybook (front matter dropped)
  {
    echo "import { Meta } from '@storybook/addon-docs/blocks';"
    echo
    echo '<Meta title="Introduction" />'
    echo
    awk 'BEGIN{c=0} /^---$/ && c<2 {c++; next} c>=2' "$ex/docs/introduction.md"
  } >"$dir/sb-docs/introduction.mdx" # outside docs/ so soroe only sees the .md
  # MDX pages the example may carry are dropped so both tools document the same thing
  # (and results stay comparable across soroe commits)
  find "$dir/src" -name '*.mdx' -delete
  cp "$ex"/docs/*.md "$dir/docs/" # soroe reads the .md, Storybook the .mdx
  install_fixture sample "$dir"
}

echo "▶ fixture: sample"
sample "$WORK/fixtures/sample"

echo "▶ fixture: sample-300"
sample "$WORK/fixtures/sample-300"
mkdir -p "$WORK/fixtures/sample-300/src/gen"
for i in $(seq 1 300); do
  sed -e "s#from './Button'#from '../components/Button'#" \
    -e "s#title: 'Components/Button'#title: 'Gen/G$((i / 50))/Button$i'#" \
    "$WORK/fixtures/sample-300/src/components/Button.stories.tsx" >"$WORK/fixtures/sample-300/src/gen/Button$i.stories.tsx"
done

echo "▶ fixture: mantine"
dir="$WORK/fixtures/mantine"
rm -rf "$dir" && mkdir -p "$dir"
cp -R "$HERE/fixtures/mantine/." "$dir/"
rm -f "$dir/bun.lock"
install_fixture mantine "$dir"
bun "$HERE/lib/prepare-mantine.ts" "$WORK/mantine-src" "$dir"
