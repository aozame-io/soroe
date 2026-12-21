#!/usr/bin/env bash
# PR の見た目の差分を、コミットした基準画像なしで出す（CI の stories ジョブ）。
#
#   1. base（PR の向き先）の作業ツリーで、base の CLI を使って全ストーリーを撮り、一時フォルダに基準として置く
#   2. いまの作業ツリーで撮り直して比べる。差分は visual-report/<例>/ に HTML で出る
#
# 同じマシン・同じ Chrome で両方を撮るので、OS やフォントの違いによる揺れが入らない。
# 使い方: scripts/visual-against-base.sh <base の作業ツリー> [レポートの置き場]
set -euo pipefail

base_dir=$(cd "${1:?base の作業ツリーを渡す}" && pwd)
report_dir=${2:-visual-report}
snapshots=$(mktemp -d)
trap 'rm -rf "$snapshots"' EXIT

# 依存だけ入れる（prepare の Git フックの導入などは base の作業ツリーでは要らない）
(cd "$base_dir" && bun install --frozen-lockfile --ignore-scripts)

# base は base 自身の CLI で撮る。いまの CLI で base の例を束ねると、レンダラー（いまの node_modules の React）と
# ストーリー（base の node_modules の React）で React が 2 つになり、フックが動かない。
# base の CLI に --visual がまだ無いとき（この機能が入る前の base）だけ、いまの src を base に重ねて使う。
if ! grep -q -- "--visual" "$base_dir/src/cli.ts"; then
  rm -rf "$base_dir/src"
  cp -R src "$base_dir/src"
fi

status=0
for example in react hono vanilla tailwind; do
  if [ -d "$base_dir/examples/$example" ]; then
    # base 側で落ちるストーリーがあっても、撮れたぶんは基準にする（撮れなかったものは PR 側で「新規」になる）
    echo "::group::base の $example を撮る"
    (cd "$base_dir" && bun src/cli.ts test --update --missing write --cwd "examples/$example" \
      --snapshots "$snapshots/$example" --report "$snapshots/report-$example") || true
    echo "::endgroup::"
  fi
  # base に無いストーリーは「新規」として載せるだけで落とさない
  bun src/cli.ts test --visual --missing skip --cwd "examples/$example" \
    --snapshots "$snapshots/$example" --report "$report_dir/$example" || status=1
done
exit "$status"
