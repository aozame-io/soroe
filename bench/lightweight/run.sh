#!/usr/bin/env bash
# soroe と軽量系の Storybook 代替（と Storybook）を、同じカタログで比べる。README.md を参照。
#
#   bash bench/lightweight/run.sh [tool...]      # 全部（tool を並べるとそれだけ）
#
# 環境変数
#   WORK=/tmp/soroe-lightweight   各ツールのプロジェクトを作る場所（リポジトリの外）
#   OUT=bench/lightweight/results/<label>   結果の置き場所
#   LABEL=<soroe の commit>        結果フォルダの名前
#   ROUNDS=5 RUNS=3               build の回数 / dev の起動回数
#   ONLY="build verify dev install"   やる計測だけを並べる
#   BUN_CHROME_PATH=<chrome>      Playwright の Chrome（Playwright が入れたものを使わないとき）
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../.." && pwd)
WORK=${WORK:-/tmp/soroe-lightweight}
LABEL=${LABEL:-$(git -C "$repo" rev-parse --short HEAD)}
OUT=${OUT:-$here/results/$LABEL}
ROUNDS=${ROUNDS:-5}
RUNS=${RUNS:-3}
ONLY=${ONLY:-build verify dev install}

mkdir -p "$WORK" "$OUT"
WORK=$(cd "$WORK" && pwd)

echo "== pack soroe ($LABEL)"
rm -f "$WORK"/soroe-*.tgz
(cd "$repo" && bun pm pack --quiet --destination "$WORK" >/dev/null)
mv "$WORK"/soroe-*.tgz "$WORK/soroe.tgz"

echo "== set up the projects in $WORK"
bun "$here/gen.ts" "$WORK" "$@"

cat >"$OUT/meta.json" <<EOF
{
  "label": "$LABEL",
  "soroe": "$(git -C "$repo" rev-parse --short HEAD)",
  "bun": "$(bun --version)",
  "node": "$(node --version)",
  "cpus": "$(nproc)",
  "date": "$(date -u +%Y-%m-%dT%H:%MZ)",
  "rounds": "$ROUNDS",
  "runs": "$RUNS"
}
EOF

for step in $ONLY; do
  echo "== $step"
  case $step in
  build) bun "$here/build.ts" "$WORK" "$ROUNDS" "$OUT/build.json" "$@" ;;
  # 描画チェックは build の出力を見るので、build の後に回す
  verify) bun "$here/verify.ts" "$WORK" "$OUT/verify.json" "$@" ;;
  dev) bun "$here/dev.ts" "$WORK" "$RUNS" "$OUT/dev.json" "$@" ;;
  install) bun "$here/install.ts" "$WORK" "$OUT/install.json" "$@" ;;
  *)
    echo "unknown step: $step" >&2
    exit 1
    ;;
  esac
done

bun "$here/report.ts" "$OUT"
