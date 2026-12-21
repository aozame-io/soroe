#!/usr/bin/env bash
# PR の見た目の差分を、コミットした基準画像なしで出す（CI の stories ジョブ）。
#
#   1. base（PR の向き先）の作業ツリーで、いまの CLI を使って全ストーリーを撮り、一時フォルダに基準として置く
#   2. いまの作業ツリーで撮り直して比べる。差分は visual-report/<例>/ に HTML で出る
#
# 同じマシン・同じ Chrome で両方を撮るので、OS やフォントの違いによる揺れが入らない。
# 使い方: scripts/visual-against-base.sh <base の作業ツリー> [レポートの置き場]
set -euo pipefail

base_dir=$(cd "${1:?base の作業ツリーを渡す}" && pwd)
report_dir=${2:-visual-report}
snapshots=$(mktemp -d)
trap 'rm -rf "$snapshots"' EXIT

(cd "$base_dir" && bun install --frozen-lockfile)

status=0
for example in react hono vanilla; do
  if [ -d "$base_dir/examples/$example" ]; then
    # base 側で落ちるストーリーがあっても、撮れたぶんは基準にする
    bun src/cli.ts test --update --missing write --cwd "$base_dir/examples/$example" \
      --snapshots "$snapshots/$example" --report "$snapshots/report-$example" >/dev/null || true
  fi
  # base に無いストーリーは「新規」として載せるだけで落とさない
  bun src/cli.ts test --visual --missing skip --cwd "examples/$example" \
    --snapshots "$snapshots/$example" --report "$report_dir/$example" || status=1
done
exit "$status"
