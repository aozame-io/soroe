#!/usr/bin/env bash
# Makes $WORK/fixtures/scale-<N> for each N: the generated catalog + a node_modules that links every
# package of the mantine fixture (Storybook 11.0.7 react-vite, React 19.3.1, satteri for MDX),
# and node_modules/soroe -> $WC_DIR.
# usage: WC_DIR=<checkout> bash setup.sh 1000 5000 ...   (needs ../lib/setup.sh run once for the mantine fixture)
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${WORK:-/tmp/wc-bench-work}
WC_DIR=${WC_DIR:-$(cd "$HERE/../.." && pwd)} # default: this checkout (with mise install done)
src="$WORK/fixtures/mantine/node_modules"
[ -d "$src" ] || {
  echo "run ../lib/setup.sh first (mantine fixture)" >&2; exit 1
}
for n in "$@"; do
  dir="$WORK/fixtures/scale-$n"
  mkdir -p "$dir/node_modules" "$dir/.storybook" "$dir/.soroe"
  for p in "$src"/* "$src"/.bin; do
    name=$(basename "$p")
    [ "$name" = soroe ] && continue
    ln -sfn "$p" "$dir/node_modules/$name"
  done
  ln -sfn "$WC_DIR/node_modules/satteri" "$dir/node_modules/satteri"
  ln -sfn "$WC_DIR" "$dir/node_modules/soroe"
  cp "$src/../tsconfig.json" "$dir/" 2>/dev/null || true
  echo '{ "name": "fx-scale", "private": true, "type": "module" }' >"$dir/package.json"
  cat >"$dir/soroe.config.ts" <<'CFG'
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ title: 'Scale', renderer: 'react', stories: ['stories/**/*.stories.tsx'] });
CFG
  echo "export default {};" >"$dir/.soroe/preview.tsx"
  cat >"$dir/.storybook/main.ts" <<'CFG'
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.tsx'],
  addons: [],
  framework: { name: '@storybook/react-vite', options: {} },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  viteFinal: (c) => ({ ...c, resolve: { ...c.resolve, alias: { ...(c.resolve?.alias ?? {}), '@soroe/soroe/test': 'storybook/test' } } }),
};
export default config;
CFG
  echo "export default {};" >"$dir/.storybook/preview.ts"
  bun "$HERE/gen.ts" "$dir" "$n"
done
