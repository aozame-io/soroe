#!/usr/bin/env bash
# Mutation sample of the unit tests (see mutate.ts). TypeScript (for its parser) goes to $WORK.
#
#   bash bench/mutation/run.sh src/csf.ts src/storySort.ts   # given files
#   MAX=40 bash bench/mutation/run.sh src/png.ts              # more mutants per file (default 25)
#
# Runs in place on this checkout: don't edit files while it runs.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
work="${WORK:-/tmp/soroe-mutation}"
mkdir -p "$work"
if [ ! -f "$work/node_modules/typescript/package.json" ]; then
  (cd "$work" && echo '{"private":true}' >package.json && bun add --exact typescript@5.9.3 >/dev/null)
fi
NODE_PATH="$work/node_modules" exec bun --cwd "$here/../.." "$here/mutate.ts" "$@"
