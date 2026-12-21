#!/usr/bin/env bash
# match-config.sh <fixture-dir>: writes .storybook-match = the fixture's .storybook doing the same work as
# soroe: docgen ON (Storybook 11's docgen server, which feeds Controls and the args table), autodocs,
# a11y, the same addons; switched off only the component manifests, which soroe has no counterpart for.
# (Turning docgenServer off as well makes Storybook fall back to the react-docgen package instead.)
set -euo pipefail
d=$1
rm -rf "$d/.storybook-match" && cp -R "$d/.storybook" "$d/.storybook-match"
m="$d/.storybook-match/main.ts"
sed -i -E "s#^(  core: )#  features: { componentsManifest: false, experimentalComponentsManifest: false } as never,\n\1#" "$m"
