#!/usr/bin/env bash
# lean-config.sh <fixture-dir>: writes .storybook-lean = the fixture's .storybook with the work soroe
# does not do switched off (react-docgen / vue-docgen / svelte docgen, component manifests). Same addons.
set -euo pipefail
d=$1
rm -rf "$d/.storybook-lean" && cp -R "$d/.storybook" "$d/.storybook-lean"
m="$d/.storybook-lean/main.ts"
sed -i -E "s#options: \{\}#options: { docgen: false } as never#" "$m"
sed -i -E "s#^(  core: )#  typescript: { reactDocgen: false },\n  features: { componentsManifest: false, experimentalComponentsManifest: false, docgenServer: false } as never,\n\1#" "$m"
