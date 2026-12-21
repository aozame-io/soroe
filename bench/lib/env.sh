#!/usr/bin/env bash
# Writes the machine / version info for a results dir. usage: env.sh <out.json>  (needs WORK, MANTINE_REF)
set -euo pipefail
OUT=$1
cat >"$OUT" <<JSON
{ "date": "$(date -u +%FT%TZ)", "cpu": "$(grep -m1 'model name' /proc/cpuinfo 2>/dev/null | cut -d: -f2 | xargs || sysctl -n machdep.cpu.brand_string)",
  "cores": $(getconf _NPROCESSORS_ONLN), "memGB": $(awk '/MemTotal/ {printf "%d", $2/1048576}' /proc/meminfo 2>/dev/null || echo 0), "os": "$(uname -sr)",
  "bun": "$(bun --version)", "node": "$(node --version)", "wcRef": "$(git -C "$WORK/soroe" rev-parse --short HEAD)", "mantineRef": "$MANTINE_REF",
  "storybook": "$(node -p "require('$WORK/fixtures/sample/node_modules/storybook/package.json').version")",
  "vite": "$(node -p "require('$WORK/fixtures/sample/node_modules/vite/package.json').version")" }
JSON
